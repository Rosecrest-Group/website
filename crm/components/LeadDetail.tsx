"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/crm/lib/api";
import type { LeadDetail as LeadDetailType, Message, SurveyLevel, SurveyType } from "@/crm/types";
import { getCachedLead, setCachedLead } from "@/crm/lib/leadDetailCache";
import {
  BEDROOM_BAND_LABELS,
  CRM_BASE_PATH,
  INTAKE_DOCUMENT_TYPE_LABELS,
  LEAD_STAGE_LABELS,
  LOST_REASON_OPTIONS,
  returnToPipelineLabel,
  formatPropertyValueLabel,
  intakeMessageLabel,
  leadSourceDisplay,
  surveyLevelLabel,
} from "@/crm/lib/constants";
import { cn } from "@/lib/utils";
import { ArrowLeft, ChevronRight, Maximize2, X } from "lucide-react";
import PhoneButton from "@/crm/components/PhoneButton";
import CrmPageContent from "@/crm/components/layout/CrmPageContent";
import CrmPanel from "@/crm/components/ui/CrmPanel";
import CrmModal from "@/crm/components/ui/CrmModal";
import CurvedContainer from "@/crm/components/ui/CurvedContainer";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import SlidingPaneTabs, {
  SlidingPane,
  THREAD_PANE_LABEL,
  THREAD_PANES,
  type ThreadPane,
} from "@/crm/components/ui/SlidingPaneTabs";
import StatusPill, { leadStageToPillVariant } from "@/crm/components/ui/StatusPill";
import LoadingSpinner from "@/crm/components/ui/LoadingSpinner";
import TextField from "@/crm/components/ui/TextField";
import SelectField from "@/crm/components/ui/SelectField";
import ConfirmModal from "@/crm/components/ui/ConfirmModal";
import CopyValue, { EditValueButton } from "@/crm/components/ui/CopyValue";
import CreateTaskModal from "@/crm/components/CreateTaskModal";
import { toast } from "sonner";
import LeadInternalNotesPanel from "@/crm/components/LeadInternalNotesPanel";
import LeadMessageThread from "@/crm/components/LeadMessageThread";
import ActivityFeed from "@/crm/components/ActivityFeed";
import LeadChatPanel from "@/crm/components/LeadChatPanel";
import { isMissingPhone, isToConfirm } from "@/crm/lib/liveChat";
import Cpr35LeadPanel from "@/crm/components/cpr35/Cpr35LeadPanel";
import LeadTags from "@/crm/components/LeadTags";
import LeadWorkflowASend from "@/crm/components/LeadWorkflowASend";
import SurveyTypeSelect from "@/crm/components/SurveyTypeSelect";
import EmbeddedLeadProfile from "@/crm/components/EmbeddedLeadProfile";
import LeadAttributionPanel from "@/crm/components/LeadAttributionPanel";
import LeadJourney from "@/crm/components/LeadJourney";
import EditLeadDetailsModal from "@/crm/components/EditLeadDetailsModal";
import { useCrmTopBar } from "@/crm/lib/crmTopBarContext";
import { filterLeadThreadActivities } from "@/crm/lib/threadActivities";
import { getCachedCurrentUser } from "@/crm/lib/currentUserCache";
import { storedListFiltersHref } from "@/crm/lib/listFilters";
import { canMutateLeads, canSkipWorkflowWait } from "@/crm/lib/rbac";
import { doneTopProgress, startTopProgress } from "@/crm/lib/topProgress";
import { prefetchLeadThreadWithActivities } from "@/crm/lib/loadLeadThread";
import { leadToTaskLabel } from "@/crm/lib/taskForm";

const LEAD_PANES = [...THREAD_PANES, "journey"] as const;
type LeadPane = (typeof LEAD_PANES)[number];
const LEAD_PANE_LABEL: Record<LeadPane, string> = { ...THREAD_PANE_LABEL, journey: "Journey" };

function leadsListHref(): string {
  return storedListFiltersHref(
    "leads",
    `${CRM_BASE_PATH}/leads`,
    ["stage", "source", "page"],
    { stage: "", source: "", page: "" },
  );
}

const DEFAULT_LEADS_HREF = `${CRM_BASE_PATH}/leads`;

function subscribeLeadsHref(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function formatRelative(dateStr: string) {
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function isLeadPaid(lead: LeadDetailType | null | undefined): boolean {
  return lead?.job?.paymentStatus === "PAID" || Boolean(lead?.paid);
}

function paymentStatusSub(lead: LeadDetailType): string {
  if (isLeadPaid(lead) && !lead.job && !lead.convertedToJobId) {
    return "Payment received · job pending";
  }
  if (isLeadPaid(lead)) return "Payment received";
  if (lead.stage === "CONVERTED") return "Won · not yet paid";
  if (!lead.quotedAmount) return "No payment link yet";
  if (lead.paymentLinkClickedAt) {
    return `Stripe link sent · clicked ${formatRelative(lead.paymentLinkClickedAt)}`;
  }
  return "Stripe link sent · not clicked";
}

function nextWorkflowStepText(lead: LeadDetailType): string {
  if (lead.cadenceStopped || lead.stage === "LOST" || lead.stage === "CONVERTED") {
    return "No further messages scheduled";
  }
  if (lead.nextWorkflowStep?.label) return lead.nextWorkflowStep.label;
  const currentCadenceStep = lead.journey?.find((s) => s.status === "current");
  if (currentCadenceStep?.name) return currentCadenceStep.name;
  if (lead.cadenceRun?.nextRunAt) return "Scheduled follow-up";
  return "No active workflow";
}

function formatSchedule(iso: string): string {
  const d = new Date(iso);
  const diff = d.getTime() - Date.now();
  const hours = Math.round(Math.abs(diff) / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  const rel =
    diff >= 0
      ? days >= 1
        ? `in ${days}d ${remHours}h`
        : hours >= 1
          ? `in ${hours}h`
          : "soon"
      : days >= 1
        ? `${days}d overdue`
        : "due now";
  return `${rel} · ${d.toLocaleString()}`;
}

function ToConfirmChip() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
      To confirm
    </span>
  );
}

export default function LeadDetail({
  id,
  embedded = false,
  onClose,
  onDeleted,
  onUpdated,
  initialPane,
  returnCampaignId,
}: {
  id: string;
  embedded?: boolean;
  onClose?: () => void;
  onDeleted?: () => void;
  onUpdated?: () => void;
  initialPane?: ThreadPane;
  returnCampaignId?: string;
}) {
  const router = useRouter();
  const { setLeft: setTopBar } = useCrmTopBar();
  const [lead, setLead] = useState<LeadDetailType | null>(() => getCachedLead(id));
  const [loading, setLoading] = useState(() => !getCachedLead(id));
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<LeadPane>(initialPane ?? "messages");
  const [noteTargetMessage, setNoteTargetMessage] = useState<Message | null>(null);
  const [notesMounted, setNotesMounted] = useState(initialPane === "internal");
  const [activityMounted, setActivityMounted] = useState(initialPane === "activity");
  const [journeyMounted, setJourneyMounted] = useState(false);
  const [messagesMaximized, setMessagesMaximized] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [showMarkLost, setShowMarkLost] = useState(false);
  const [lostReason, setLostReason] = useState(LOST_REASON_OPTIONS[0]?.value ?? "OTHER");
  const [lostReasonNote, setLostReasonNote] = useState("");
  const [markingLost, setMarkingLost] = useState(false);
  const [conversationMove, setConversationMove] = useState<"enter" | "return" | null>(null);
  const [conversationError, setConversationError] = useState<string | null>(null);
  const [bringingBack, setBringingBack] = useState(false);
  const [bringBackError, setBringBackError] = useState<string | null>(null);
  const [stoppingAutomation, setStoppingAutomation] = useState(false);
  const [moveToPaidConfirmOpen, setMoveToPaidConfirmOpen] = useState(false);
  const [movingToPaid, setMovingToPaid] = useState(false);
  const [moveToPaidError, setMoveToPaidError] = useState<string | null>(null);
  const [moveToPaidAmount, setMoveToPaidAmount] = useState("");
  const [moveToPaidSurveyLevel, setMoveToPaidSurveyLevel] = useState<SurveyLevel>("LEVEL_2");
  const [surveyTypes, setSurveyTypes] = useState<SurveyType[]>([]);
  const [markWonConfirmOpen, setMarkWonConfirmOpen] = useState(false);
  const [markingWon, setMarkingWon] = useState(false);
  const [markWonError, setMarkWonError] = useState<string | null>(null);
  const [markWonAmount, setMarkWonAmount] = useState("");
  const [markWonSurveyLevel, setMarkWonSurveyLevel] = useState<SurveyLevel>("LEVEL_2");
  const [pendingSurveyType, setPendingSurveyType] = useState<string | null>(null);
  const [savingSurveyType, setSavingSurveyType] = useState(false);
  const [surveyTypeError, setSurveyTypeError] = useState<string | null>(null);
  const [canChangeSurveyType, setCanChangeSurveyType] = useState(() => {
    const role = getCachedCurrentUser()?.role;
    return role ? canMutateLeads(role) : false;
  });
  const [canAdvanceWorkflow, setCanAdvanceWorkflow] = useState(() => {
    const role = getCachedCurrentUser()?.role;
    return role ? canSkipWorkflowWait(role) : false;
  });
  const [showAdvanceWorkflow, setShowAdvanceWorkflow] = useState(false);
  const [advancingWorkflow, setAdvancingWorkflow] = useState(false);
  const [advanceWorkflowError, setAdvanceWorkflowError] = useState<string | null>(null);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [editDetailsOpen, setEditDetailsOpen] = useState(false);
  const [teamMembers, setTeamMembers] = useState<Array<{ id: string; fullName: string }>>([]);

  function reload(options?: { silent?: boolean }) {
    if (!options?.silent) setLoading(true);
    void prefetchLeadThreadWithActivities(id);
    return api
      .getLead(id)
      .then((l) => {
        setCachedLead(id, l);
        setLead(l);
        return l;
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => {
        if (!options?.silent) setLoading(false);
      });
  }

  useEffect(() => {
    void prefetchLeadThreadWithActivities(id);
    const cached = getCachedLead(id);
    if (cached) {
      setLead(cached);
      setLoading(false);
      setError("");
      // Refresh in background so hover-prefetch stays fresh
      reload({ silent: true });
      return;
    }
    setLead(null);
    setError("");
    reload();
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    api
      .listSurveyTypes({ includeArchived: true })
      .then((result) => {
        if (!cancelled) setSurveyTypes(result.items);
      })
      .catch(() => {
        if (!cancelled) setSurveyTypes([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll while waiting for the customer to open the pay link so the CRM updates without a manual refresh.
  useEffect(() => {
    if (!lead || lead.stage === "CONVERTED" || lead.paymentLinkClickedAt || !lead.quotedAmount) {
      return;
    }
    const timer = window.setInterval(() => reload({ silent: true }), 8000);
    return () => window.clearInterval(timer);
  }, [id, lead?.stage, lead?.paymentLinkClickedAt, lead?.quotedAmount]);

  useEffect(() => {
    api
      .getMe()
      .then((me) => {
        setCanAdvanceWorkflow(canSkipWorkflowWait(me.role));
        setCanChangeSurveyType(canMutateLeads(me.role));
      })
      .catch(() => {
        setCanAdvanceWorkflow(false);
        setCanChangeSurveyType(false);
      });
  }, []);

  useEffect(() => {
    api
      .getMentionSuggestions()
      .then((res) => setTeamMembers(res.users.map((u) => ({ id: u.id, fullName: u.fullName }))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (embedded) return;
    const customer = lead?.customer;
    const name = customer ? `${customer.firstName} ${customer.lastName}` : undefined;
    setTopBar(<LeadDetailBreadcrumb name={name} returnCampaignId={returnCampaignId} />);
    return () => setTopBar(null);
  }, [embedded, lead, returnCampaignId, setTopBar]);

  async function stopAutomation() {
    setStoppingAutomation(true);
    try {
      await api.stopCadence(id);
      reload({ silent: true });
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setStoppingAutomation(false);
    }
  }

  async function triggerNextWorkflowStep() {
    setAdvancingWorkflow(true);
    setAdvanceWorkflowError(null);
    try {
      const sent = nextStep?.detail || nextStep?.label;
      await api.advanceLeadWorkflow(id);
      setShowAdvanceWorkflow(false);
      toast.success(sent ? `Next step triggered · ${sent}` : "Next step triggered");
      reload({ silent: true });
    } catch (e) {
      setAdvanceWorkflowError(e instanceof Error ? e.message : "Failed to send the next step");
    } finally {
      setAdvancingWorkflow(false);
    }
  }

  async function moveConversation(direction: "enter" | "return") {
    setConversationMove(direction);
    setConversationError(null);
    try {
      if (direction === "enter") {
        await api.markLeadInConversation(id);
        toast.success("Moved to In conversation");
      } else {
        await api.returnLeadToPipeline(id);
        toast.success("Returned to the pipeline");
      }
      reload({ silent: true });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not update this lead";
      setConversationError(message);
      toast.error(message);
    } finally {
      setConversationMove(null);
    }
  }

  async function bringBack() {
    if (bringingBack) return;
    setBringingBack(true);
    setBringBackError(null);
    try {
      await api.bringLeadBack(id);
      toast.success("Brought back to Awaiting payment.");
      reload({ silent: true });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not bring this lead back";
      setBringBackError(message);
      toast.error(message);
    } finally {
      setBringingBack(false);
    }
  }

  async function markLost() {
    setMarkingLost(true);
    try {
      await api.markLeadLost(id, lostReason, lostReasonNote.trim() || undefined);
      setShowMarkLost(false);
      setLostReasonNote("");
      reload({ silent: true });
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setMarkingLost(false);
    }
  }
  async function markWon() {
    if (markingWon || !lead || lead.stage === "CONVERTED") return;
    const amount = Number(markWonAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setMarkWonError("Enter a valid amount greater than 0.");
      return;
    }
    if (!markWonSurveyLevel) {
      setMarkWonError("Select a survey type.");
      return;
    }
    setMarkingWon(true);
    setMarkWonError(null);
    try {
      await api.markLeadWon(id, amount, { surveyLevel: markWonSurveyLevel });
      setMarkWonConfirmOpen(false);
      reload({ silent: true });
    } catch (e) {
      setMarkWonError(e instanceof Error ? e.message : "Failed to mark as won");
    } finally {
      setMarkingWon(false);
    }
  }

  function openMarkWon() {
    if (!lead) return;
    setMarkWonError(null);
    setMarkWonAmount(
      lead.quotedAmount != null && lead.quotedAmount > 0 ? String(lead.quotedAmount) : ""
    );
    setMarkWonSurveyLevel(lead.surveyLevel ?? "LEVEL_2");
    setMarkWonConfirmOpen(true);
  }

  function openMoveToPaid() {
    if (!lead) return;
    setMoveToPaidError(null);
    setMoveToPaidAmount(
      lead.quotedAmount != null && lead.quotedAmount > 0 ? String(lead.quotedAmount) : ""
    );
    setMoveToPaidSurveyLevel(lead.surveyLevel ?? "LEVEL_2");
    setMoveToPaidConfirmOpen(true);
  }

  function requestSurveyTypeChange(slug: string) {
    if (!lead || slug === (lead.surveyLevel ?? "") || savingSurveyType) return;
    setSurveyTypeError(null);
    setPendingSurveyType(slug);
  }

  async function confirmSurveyTypeChange() {
    if (!lead || !pendingSurveyType || savingSurveyType) return;
    setSavingSurveyType(true);
    setSurveyTypeError(null);
    try {
      await api.updateLead(id, { surveyLevel: pendingSurveyType });
      setLead({ ...lead, surveyLevel: pendingSurveyType });
      setPendingSurveyType(null);
      reload({ silent: true });
    } catch (e) {
      setSurveyTypeError(e instanceof Error ? e.message : "Could not change survey type");
    } finally {
      setSavingSurveyType(false);
    }
  }

  function goToPaidJob(jobId: string) {
    setMoveToPaidConfirmOpen(false);
    toast.success("Moved to paid");
    router.push(`${CRM_BASE_PATH}/jobs/${jobId}`);
  }

  async function recoverPaidJobId(): Promise<string | null> {
    try {
      const updated = await api.getLead(id);
      setCachedLead(id, updated);
      setLead(updated);
      const jobId = updated.job?.id ?? updated.convertedToJobId;
      if (
        jobId &&
        (updated.job?.paymentStatus === "PAID" || updated.stage === "CONVERTED")
      ) {
        return jobId;
      }
    } catch {
      // ignore — caller shows the original convert error
    }
    return null;
  }

  async function convert() {
    if (movingToPaid || !lead) return;
    if (isLeadPaid(lead) && (lead.job || lead.convertedToJobId)) return;
    const amount = Number(moveToPaidAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setMoveToPaidError("Enter a valid amount greater than 0.");
      return;
    }
    if (!moveToPaidSurveyLevel) {
      setMoveToPaidError("Select a survey type.");
      return;
    }
    setMovingToPaid(true);
    setMoveToPaidError(null);
    startTopProgress();
    try {
      const result = await api.convertLead(id, amount, {
        surveyLevel: moveToPaidSurveyLevel,
      });
      goToPaidJob(result.job.id);
    } catch (e) {
      const recoveredId = await recoverPaidJobId();
      if (recoveredId) {
        goToPaidJob(recoveredId);
        return;
      }
      const msg = e instanceof Error ? e.message : "Failed to move to paid";
      setMoveToPaidError(msg);
      toast.error(msg);
    } finally {
      doneTopProgress();
      setMovingToPaid(false);
    }
  }

  async function deleteLead() {
    setDeleting(true);
    try {
      await api.deleteLead(id);
      if (embedded) {
        onDeleted?.();
      } else {
        router.push(leadsListHref());
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete lead");
      setDeleting(false);
    }
  }

  const automationActive = Boolean(
    lead &&
      !lead.cadenceStopped &&
      lead.stage !== "LOST" &&
      lead.stage !== "CONVERTED" &&
      lead.stage !== "IN_CONVERSATION"
  );
  const nextStep = automationActive && lead ? lead.nextWorkflowStep : null;
  const nextRun =
    nextStep?.scheduledAt ?? (automationActive && lead ? lead.cadenceRun?.nextRunAt : null);
  const canTriggerNextStep =
    canAdvanceWorkflow &&
    Boolean(nextStep?.canSkipWait) &&
    Boolean(nextStep?.scheduledAt && new Date(nextStep.scheduledAt).getTime() > Date.now());
  const canStopAutomation =
    lead &&
    lead.stage !== "CONVERTED" &&
    lead.stage !== "LOST" &&
    lead.stage !== "IN_CONVERSATION" &&
    !lead.cadenceStopped;
  const canMarkLost = lead && lead.stage !== "CONVERTED" && lead.stage !== "LOST";
  const canBringBack = lead?.stage === "LOST";
  const broughtBack =
    Boolean(lead?.lostReason) &&
    Boolean(lead?.cadenceStopped) &&
    lead?.stage !== "LOST" &&
    lead?.stage !== "CONVERTED" &&
    lead?.stage !== "IN_CONVERSATION";
  const canEnterConversation = Boolean(
    lead &&
      lead.stage !== "CONVERTED" &&
      lead.stage !== "LOST" &&
      lead.stage !== "IN_CONVERSATION"
  );
  const canReturnToPipeline = lead?.stage === "IN_CONVERSATION";
  const returnLabel = returnToPipelineLabel(lead?.stageBeforeConversation);
  const canMarkWon =
    lead &&
    lead.stage !== "CONVERTED" &&
    lead.stage !== "LOST" &&
    lead.stage !== "IN_CONVERSATION" &&
    !lead.convertedToJobId;
  const needsFulfilmentJob =
    Boolean(lead && isLeadPaid(lead) && !lead.job && !lead.convertedToJobId);
  const canMoveToPaid =
    Boolean(
      lead &&
        lead.stage !== "LOST" &&
        lead.stage !== "IN_CONVERSATION" &&
        ((!isLeadPaid(lead) && lead.stage !== "CONVERTED") || needsFulfilmentJob)
    );

  const contentWrapperClass = embedded ? "space-y-6" : "";

  if (loading) {
    return embedded ? (
      <div className="relative flex justify-center py-12">
        {onClose ? (
          <button
            type="button"
            className="absolute right-0 top-3 flex size-8 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-sidebar hover:text-ink"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        ) : null}
        <LoadingSpinner />
      </div>
    ) : (
      <CrmPageContent>
        <LoadingSpinner />
      </CrmPageContent>
    );
  }

  if (error || !lead) {
    return embedded ? (
      <div className="relative pr-10">
        {onClose ? (
          <button
            type="button"
            className="absolute right-0 top-0 flex size-8 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-sidebar hover:text-ink"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        ) : null}
        <p className="text-red-600">{error || "Lead not found"}</p>
      </div>
    ) : (
      <CrmPageContent>
        <p className="text-red-600">{error || "Lead not found"}</p>
        <SecondaryButton type="button" className="mt-4 w-auto" onClick={() => router.push(leadsListHref())}>
          Back to leads
        </SecondaryButton>
      </CrmPageContent>
    );
  }

  const customer = lead.customer;
  const initials = customer
    ? `${customer.firstName[0]}${customer.lastName[0]}`
    : "??";

  const possibleDuplicates = lead.possibleDuplicateLeads ?? [];
  const additionalQuotes = (lead.activities ?? []).filter((a) => a.type === "lead.additional_quote");
  const latestChat = lead.chats?.[0] ?? null;
  const isChatLead = lead.source === "LIVE_CHAT";
  // A chat lead's enquiry is shown in the Chat enquiry panel, so it is not repeated here.
  const intakeMessage = isChatLead && latestChat ? null : lead.intakeMessage;
  const lostReasonLabel =
    lead.lostReason
      ? (LOST_REASON_OPTIONS.find((option) => option.value === lead.lostReason)?.label ??
        lead.lostReason.replace(/_/g, " "))
      : null;

  const detailBody = (
    <>
      {lead.stage === "IN_CONVERSATION" && (
        <div className="mb-6 rounded-xl border border-line bg-sidebar px-4 py-3 text-sm text-ink">
          <p className="font-medium">In conversation</p>
          <p className="mt-1 text-ink-muted">
            Quote chase is stopped. Replies still land on this lead. {returnLabel} when this becomes a job.
          </p>
        </div>
      )}

      {lead.stage === "LOST" && (
        <div className="mb-6 rounded-xl border border-line bg-sidebar px-4 py-3 text-sm text-ink">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium">Marked lost</p>
              <p className="mt-0.5 text-ink-muted">
                {lostReasonLabel ?? "No reason given"}
                {lead.lostReasonNote ? ` — ${lead.lostReasonNote}` : ""}
              </p>
            </div>
            <PrimaryButton
              type="button"
              className="w-auto shrink-0"
              disabled={bringingBack}
              onClick={() => void bringBack()}
            >
              {bringingBack ? "Bringing back…" : "Bring back"}
            </PrimaryButton>
          </div>
          {bringBackError ? <p className="mt-2 text-sm text-red-600">{bringBackError}</p> : null}
        </div>
      )}

      {broughtBack && (
        <div className="mb-6 rounded-xl border border-line bg-sidebar px-4 py-3 text-sm text-ink">
          <p className="font-medium">Brought back</p>
          <p className="mt-1 text-ink-muted">
            Automation stays off, so the quote chase will not send. Move to paid when they pay.
          </p>
        </div>
      )}

      {lead.stage === "CONVERTED" && isLeadPaid(lead) && !lead.job && !lead.convertedToJobId && (
        <div className="mb-6 rounded-xl border border-line bg-sidebar px-4 py-3 text-sm text-ink">
          <p className="font-medium">Payment received</p>
          <p className="mt-1 text-ink-muted">
            Stripe payment is saved. The survey job has not been created yet — use Move to paid.
          </p>
        </div>
      )}

      {lead.stage === "CONVERTED" && !isLeadPaid(lead) && (
        <div className="mb-6 rounded-xl border border-brand-light bg-brand-muted px-4 py-3 text-sm text-ink">
          <p className="font-medium">Marked as won</p>
          <p className="mt-1 text-ink-muted">
            {lead.quotedAmount != null ? `£${lead.quotedAmount} recorded as revenue.` : "Quote recorded as revenue."}
          </p>
        </div>
      )}

      {additionalQuotes.length > 0 && (
        <div className="mb-6 rounded-xl border border-brand-light bg-brand-muted px-4 py-3 text-sm text-ink">
          <p className="font-medium">
            Also requested{" "}
            {additionalQuotes
              .map((activity) => {
                const level =
                  typeof activity.metadata?.surveyLevel === "string"
                    ? activity.metadata.surveyLevel
                    : "";
                const amount =
                  typeof activity.metadata?.quotedAmount === "number"
                    ? activity.metadata.quotedAmount
                    : null;
                const label = surveyLevelLabel(level, surveyTypes) || "another survey";
                return amount != null ? `${label} (£${amount})` : label;
              })
              .join(" and ")}
          </p>
          <p className="mt-1 text-ink-muted">
            Kept as one lead. Original request was{" "}
            {lead.surveyLevel ? surveyLevelLabel(lead.surveyLevel, surveyTypes) : "the first survey"}
            {lead.quotedAmount != null ? ` (£${lead.quotedAmount})` : ""}. Partner credit-back applies on the extra enquiry.
          </p>
        </div>
      )}

      {possibleDuplicates.length > 0 && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-medium">
            Possible duplicate — this phone number is shared with{" "}
            {possibleDuplicates.length === 1 ? "another lead" : `${possibleDuplicates.length} other leads`}
          </p>
          <ul className="mt-2 space-y-1.5">
            {possibleDuplicates.map((related) => (
              <li key={related.leadId} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  {related.customerName} · {related.customerEmail} · {related.propertyAddress},{" "}
                  {related.propertyPostcode}
                </span>
                <Link
                  href={`/crm/leads/${related.leadId}`}
                  className="font-medium underline underline-offset-2"
                >
                  Open lead
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs opacity-80">
            The email addresses differ, so these were kept separate. Mark one as lost if it is a duplicate.
          </p>
        </div>
      )}

      {embedded ? (
        <EmbeddedLeadProfile
          lead={lead}
          surveyTypes={surveyTypes}
          onLeadChange={setLead}
          onClose={onClose}
          onSent={() => reload({ silent: true })}
          onCreateTask={() => setCreateTaskOpen(true)}
          onEditDetails={() => setEditDetailsOpen(true)}
          onStopAutomation={() => void stopAutomation()}
          stoppingAutomation={stoppingAutomation}
          canStopAutomation={Boolean(canStopAutomation)}
          canMarkLost={Boolean(canMarkLost)}
          canBringBack={Boolean(canBringBack)}
          bringingBack={bringingBack}
          bringBackError={bringBackError}
          onBringBack={() => void bringBack()}
          canEnterConversation={canEnterConversation}
          canReturnToPipeline={canReturnToPipeline}
          returnLabel={returnLabel}
          conversationMove={conversationMove}
          conversationError={conversationError}
          onEnterConversation={() => void moveConversation("enter")}
          onReturnToPipeline={() => void moveConversation("return")}
          canMarkWon={Boolean(canMarkWon)}
          canMoveToPaid={canMoveToPaid}
          markingWon={markingWon}
          movingToPaid={movingToPaid}
          onOpenMarkWon={openMarkWon}
          onOpenMoveToPaid={openMoveToPaid}
          onOpenMarkLost={() => {
            setLostReason(LOST_REASON_OPTIONS[0]?.value ?? "OTHER");
            setLostReasonNote("");
            setShowMarkLost(true);
          }}
          onOpenDelete={() => {
            setDeleteConfirm("");
            setShowDelete(true);
          }}
          nextStep={nextStep}
          nextRun={nextRun}
          canTriggerNextStep={canTriggerNextStep}
          advancingWorkflow={advancingWorkflow}
          onAdvanceWorkflow={() => {
            setAdvanceWorkflowError(null);
            setShowAdvanceWorkflow(true);
          }}
        />
      ) : (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-6">
          <CurvedContainer className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-light/35 bg-brand-muted text-sm font-semibold text-brand">
                  {initials}
                </div>
                <div className="min-w-0 pt-0.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">
                    Lead
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <h1 className="text-lg font-medium tracking-tight break-words text-ink">
                      {customer ? `${customer.firstName} ${customer.lastName}` : "Lead"}
                    </h1>
                    <EditValueButton onClick={() => setEditDetailsOpen(true)} label="Edit lead details" />
                    <StatusPill
                      variant={leadStageToPillVariant(lead.stage)}
                      label={LEAD_STAGE_LABELS[lead.stage] ?? lead.stage}
                    />
                  </div>
                </div>
              </div>

              {customer?.phone && (
                <PhoneButton
                  number={customer.phone}
                  className="shrink-0"
                  context={{
                    leadId: lead.id,
                    customerName: customer
                      ? `${customer.firstName} ${customer.lastName}`
                      : undefined,
                  }}
                />
              )}
            </div>

            <div className="mt-2 flex items-center justify-between gap-3 pl-[3.375rem]">
              <p className="font-mono text-xs text-ink-subtle break-all">
                {lead.id}
              </p>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                {latestChat?.withinBusinessHours === false ? (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-200">
                    Arrived out of hours
                  </span>
                ) : null}
                <p className="text-xs font-medium text-brand">{leadSourceDisplay(lead.source)}</p>
              </div>
            </div>

            <div className="mt-4 grid gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
              <div className="min-w-0 sm:col-span-2">
                <p className="text-xs text-ink-muted">Email</p>
                <CopyValue
                  value={customer?.email ?? ""}
                  className="text-sm font-medium break-all text-ink"
                  onEdit={() => setEditDetailsOpen(true)}
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">Phone</p>
                {isChatLead && isMissingPhone(customer?.phone) ? (
                  <span className="mt-0.5 inline-flex min-w-0 items-center gap-1.5">
                    <ToConfirmChip />
                    <EditValueButton onClick={() => setEditDetailsOpen(true)} label="Add phone number" />
                  </span>
                ) : (
                  <CopyValue
                    value={customer?.phone ?? ""}
                    className="text-sm font-medium text-ink"
                    onEdit={() => setEditDetailsOpen(true)}
                  />
                )}
              </div>
              <div className="min-w-0 sm:col-span-2">
                <p className="text-xs text-ink-muted">Property</p>
                <span className="mt-0.5 inline-flex min-w-0 items-center gap-1.5">
                  {isChatLead && isToConfirm(lead.propertyAddress) ? (
                    <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-medium text-ink">
                      <ToConfirmChip />
                      {isToConfirm(lead.propertyPostcode) ? (
                        <span className="font-normal text-ink-muted">The chat gave no address</span>
                      ) : (
                        <span className="font-normal text-ink-muted">
                          The chat gave postcode {lead.propertyPostcode} only
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-sm font-medium break-words text-ink">
                      {lead.propertyAddress},{" "}
                      {isChatLead && isToConfirm(lead.propertyPostcode) ? "postcode to confirm" : lead.propertyPostcode}
                    </span>
                  )}
                  <EditValueButton onClick={() => setEditDetailsOpen(true)} label="Edit address" />
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">Bedrooms</p>
                <p className="mt-0.5 text-sm font-medium text-ink">
                  {lead.bedroomBand
                    ? BEDROOM_BAND_LABELS[lead.bedroomBand] ?? lead.bedroomBand
                    : "—"}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">Property value</p>
                <p className="mt-0.5 text-sm font-medium text-ink">
                  {formatPropertyValueLabel(lead)}
                </p>
              </div>
              {intakeMessage || (lead.intakeDocuments?.length ?? 0) > 0 ? (
                <div className="min-w-0 sm:col-span-2">
                  <p className="text-xs text-ink-muted">
                    {intakeMessageLabel(lead.source)}
                  </p>
                  {intakeMessage ? (
                    <p className="mt-0.5 whitespace-pre-wrap text-sm font-medium text-ink">
                      {intakeMessage}
                    </p>
                  ) : null}
                  {(lead.intakeDocuments?.length ?? 0) > 0 ? (
                    <ul className={intakeMessage ? "mt-2 space-y-1" : "mt-0.5 space-y-1"}>
                      {lead.intakeDocuments!.map((doc) => (
                        <li key={doc.id}>
                          <a
                            href={doc.storageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm font-medium text-brand hover:underline"
                          >
                            {INTAKE_DOCUMENT_TYPE_LABELS[doc.type] ?? doc.type}: {doc.filename}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </div>

            {(canMarkWon || canMoveToPaid) && (
              <div className="mt-4 space-y-2 border-t border-line pt-4">
                {canMarkWon && (
                  <SecondaryButton
                    type="button"
                    className="!h-auto w-full !px-4 !py-1.5"
                    disabled={markingWon || movingToPaid}
                    onClick={openMarkWon}
                  >
                    {markingWon ? "Saving…" : "Mark as won"}
                  </SecondaryButton>
                )}
                {canMoveToPaid && (
                  <PrimaryButton
                    type="button"
                    className="!h-auto w-full !px-4 !py-1.5"
                    disabled={movingToPaid || markingWon}
                    onClick={openMoveToPaid}
                  >
                    {movingToPaid ? "Moving…" : "Move to paid"}
                  </PrimaryButton>
                )}
              </div>
            )}
          </CurvedContainer>

          {latestChat ? <LeadChatPanel chat={latestChat} fallbackMessage={lead.intakeMessage} /> : null}

          {lead.source === "B2B_PROSPECTING" && lead.b2bProspect ? (
            <CrmPanel title="B2B prospect">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-ink-muted">Type</dt>
                  <dd className="mt-0.5 text-sm text-ink">{lead.b2bProspect.kind}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Organisation</dt>
                  <dd className="mt-0.5 text-sm text-ink">{lead.b2bProspect.legalName}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-ink-muted">Tender or firm</dt>
                  <dd className="mt-0.5 text-sm text-ink">{lead.b2bProspect.title || "—"}</dd>
                </div>
                {lead.b2bProspect.valueExVat != null ? (
                  <div>
                    <dt className="text-xs text-ink-muted">Value ex VAT</dt>
                    <dd className="mt-0.5 text-sm text-ink">£{lead.b2bProspect.valueExVat.toLocaleString("en-GB")}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {lead.b2bProspect.portalUrl ? (
                  <a href={lead.b2bProspect.portalUrl} target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">
                    Open the notice
                  </a>
                ) : null}
                <Link href={`/crm/prospecting/review/${lead.b2bProspect.opportunityId}`} className="font-medium text-brand hover:underline">
                  Prospect card
                </Link>
              </div>
            </CrmPanel>
          ) : null}

          {lead.source === "B2B_PROSPECTING" ? null : (
          <div
            className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-(--color-tc-20) bg-(--color-tc-20)"
          >
            <div className="bg-white px-4 py-4">
              <p className="text-xs text-(--color-tc-30)">Survey type</p>
              {canChangeSurveyType ? (
                <div className="mt-1">
                  <SurveyTypeSelect
                    label=""
                    name="leadSurveyType"
                    value={pendingSurveyType ?? lead.surveyLevel ?? ""}
                    disabled={savingSurveyType}
                    variant="new-lead"
                    allowCreate
                    allowManage={false}
                    onCatalogChange={setSurveyTypes}
                    onChange={requestSurveyTypeChange}
                  />
                </div>
              ) : (
                <p className="mt-1 font-semibold text-(--color-tc-40)">
                  {lead.surveyLevel ? surveyLevelLabel(lead.surveyLevel, surveyTypes) : "—"}
                </p>
              )}
              {lead.quotedAmount ? (
                <p className="mt-0.5 text-xs text-(--color-tc-30)">£{lead.quotedAmount} quoted</p>
              ) : null}
            </div>
            {[
              {
                label: "Payment status",
                value: isLeadPaid(lead) ? "Paid" : lead.stage === "CONVERTED" ? "Won" : "Unpaid",
                sub: paymentStatusSub(lead),
                warn: !isLeadPaid(lead),
              },
              {
                label: "Owner",
                value: lead.assignedTo?.fullName ?? "Unassigned",
                sub: lead.assignedTo ? `Assigned ${formatRelative(lead.createdAt)}` : "",
              },
              {
                label: "Stage",
                value: LEAD_STAGE_LABELS[lead.stage] ?? lead.stage,
                sub: "Pipeline stage",
              },
            ].map((cell) => (
              <div key={cell.label} className="bg-white px-4 py-4">
                <p className="text-xs text-(--color-tc-30)">{cell.label}</p>
                <p
                  className={cn(
                    "mt-1 font-semibold text-(--color-tc-40)",
                    cell.warn && "text-amber-700"
                  )}
                >
                  {cell.value}
                </p>
                {cell.sub && <p className="mt-0.5 text-xs text-(--color-tc-30)">{cell.sub}</p>}
              </div>
            ))}
          </div>
          )}

          {lead.source === "B2B_PROSPECTING" ? null : (
          <CrmPanel title="Next workflow step">
            <p className="font-medium text-(--color-tc-40)">{nextWorkflowStepText(lead)}</p>
            {nextStep?.detail && (
              <p className="mt-1 text-sm text-(--color-tc-40)">{nextStep.detail}</p>
            )}
            {nextStep?.recipient && (
              <p className="mt-1 text-xs text-(--color-tc-30)">To {nextStep.recipient}</p>
            )}
            {nextRun && (
              <p className="mt-2 text-xs text-(--color-tc-30)">
                Next: {formatSchedule(nextRun)}
              </p>
            )}
            {nextStep?.workflowName && (
              <p className="mt-1 text-xs text-(--color-tc-30)">{nextStep.workflowName}</p>
            )}
            {canTriggerNextStep && (
              <SecondaryButton
                type="button"
                size="small"
                className="mt-3 w-full"
                disabled={advancingWorkflow}
                onClick={() => {
                  setAdvanceWorkflowError(null);
                  setShowAdvanceWorkflow(true);
                }}
              >
                Trigger next step
              </SecondaryButton>
            )}
          </CrmPanel>
          )}

          {lead.source === "B2B_PROSPECTING" ? null : (
          <LeadWorkflowASend
            leadId={lead.id}
            jobType={lead.jobType}
            jobId={lead.job?.id ?? lead.convertedToJobId}
            quotedAmount={lead.quotedAmount}
            customerEmail={customer?.email}
            customerPhone={customer?.phone}
            agentEmail={lead.job?.agentEmail ?? lead.job?.vendorEmail}
            surveyorEmail={lead.job?.assignedTo?.email}
            onSent={() => reload({ silent: true })}
          />
          )}

          <Cpr35LeadPanel lead={lead} onChanged={() => reload({ silent: true })} />

          <LeadTags
            leadId={lead.id}
            tags={lead.tags ?? []}
            onChange={(tags) => setLead((prev) => (prev ? { ...prev, tags } : prev))}
          />

          {(lead.signals?.length ?? 0) > 0 ? (
            <CrmPanel title="Conversation signals">
              <ul className="space-y-3">
                {lead.signals!.slice(0, 5).map((signal) => (
                  <li key={signal.id} className="text-sm">
                    <p className="font-medium text-(--color-tc-40)">
                      {signal.nextAction || signal.intent || "Signal"}
                    </p>
                    <p className="mt-0.5 text-xs text-(--color-tc-30)">
                      {[
                        signal.objection,
                        signal.competitorMentioned ? "Competitor mentioned" : null,
                        signal.exchangeDate
                          ? `Exchange ${new Date(signal.exchangeDate).toLocaleDateString("en-GB")}`
                          : null,
                        signal.explicitStop ? "Asked not to be contacted" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || signal.sourceKind.toLowerCase()}
                    </p>
                  </li>
                ))}
              </ul>
            </CrmPanel>
          ) : null}

          <LeadAttributionPanel
            lead={lead}
            received={formatRelative(lead.createdAt)}
            onViewJourney={() => {
              setJourneyMounted(true);
              setActiveTab("journey");
            }}
          />

          <CrmPanel title="Quick actions">
            <div className="flex flex-col gap-2">
              {canStopAutomation && (
                <SecondaryButton
                  type="button"
                  size="small"
                  className="w-full justify-start"
                  onClick={stopAutomation}
                  disabled={stoppingAutomation}
                >
                  {stoppingAutomation ? "Stopping…" : "Stop automation"}
                </SecondaryButton>
              )}
              {canEnterConversation && (
                <SecondaryButton
                  type="button"
                  size="small"
                  className="w-full justify-start"
                  onClick={() => void moveConversation("enter")}
                  disabled={conversationMove !== null}
                >
                  {conversationMove === "enter" ? "Moving…" : "In conversation"}
                </SecondaryButton>
              )}
              {canReturnToPipeline && (
                <SecondaryButton
                  type="button"
                  size="small"
                  className="w-full justify-start"
                  onClick={() => void moveConversation("return")}
                  disabled={conversationMove !== null}
                >
                  {conversationMove === "return" ? "Moving…" : returnLabel}
                </SecondaryButton>
              )}
              {conversationError && (
                <p className="text-sm text-red-600">{conversationError}</p>
              )}
              {canBringBack && (
                <SecondaryButton
                  type="button"
                  size="small"
                  className="w-full justify-start"
                  onClick={() => void bringBack()}
                  disabled={bringingBack}
                >
                  {bringingBack ? "Bringing back…" : "Bring back"}
                </SecondaryButton>
              )}
              {bringBackError && canBringBack ? (
                <p className="text-sm text-red-600">{bringBackError}</p>
              ) : null}
              {canMarkLost && (
                <SecondaryButton
                  type="button"
                  size="small"
                  className="w-full justify-start"
                  onClick={() => {
                    setLostReason(LOST_REASON_OPTIONS[0]?.value ?? "OTHER");
                    setLostReasonNote("");
                    setShowMarkLost(true);
                  }}
                >
                  Mark as lost
                </SecondaryButton>
              )}
              {lead.stage !== "CONVERTED" && (
                <SecondaryButton
                  type="button"
                  size="small"
                  className="w-full justify-start border-red-200 text-red-600 hover:border-red-400 hover:bg-red-50 hover:text-red-700"
                  onClick={() => {
                    setDeleteConfirm("");
                    setShowDelete(true);
                  }}
                >
                  Delete lead
                </SecondaryButton>
              )}
            </div>
          </CrmPanel>
        </div>

        <div className="flex min-h-0 min-w-0 flex-col lg:sticky lg:top-3 lg:h-[calc(100dvh-5.5rem)] lg:self-start">
          <CurvedContainer
            className="flex min-h-[min(32rem,calc(100dvh-8rem))] min-w-0 flex-1 flex-col overflow-hidden lg:h-full lg:min-h-0"
            showBorderAndShadow
          >
            <div className="flex shrink-0 items-center border-b border-line px-4 py-2">
              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <SlidingPaneTabs
                    id="lead-pane-tabs"
                    panes={LEAD_PANES}
                    labels={LEAD_PANE_LABEL}
                    value={activeTab}
                    onChange={(pane) => {
                      if (pane === "internal") setNotesMounted(true);
                      if (pane === "activity") setActivityMounted(true);
                      if (pane === "journey") setJourneyMounted(true);
                      setActiveTab(pane);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setCreateTaskOpen(true)}
                    className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-brand transition-colors hover:bg-brand-muted"
                  >
                    New task
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("messages");
                    setMessagesMaximized(true);
                  }}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-sidebar hover:text-ink"
                  title="Maximize messages"
                  aria-label="Maximize messages"
                >
                  <Maximize2 className="size-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
            <div className="relative min-h-0 flex-1 overflow-hidden">
              <SlidingPane panes={LEAD_PANES} pane="messages" active={activeTab}>
                <LeadMessageThread
                  leadId={lead.id}
                  customerName={
                    customer ? `${customer.firstName} ${customer.lastName}` : "Customer"
                  }
                  customerPhone={customer?.phone}
                  emailContacts={{
                    customerEmail: customer?.email,
                    customerName: customer
                      ? `${customer.firstName} ${customer.lastName}`
                      : undefined,
                    agentEmail: lead.job?.agentEmail,
                    agentName: lead.job?.agentName,
                    vendorEmail: lead.job?.vendorEmail,
                    vendorName: lead.job?.vendorName,
                    surveyorEmail: lead.job?.assignedTo?.email,
                    surveyorName: lead.job?.assignedTo?.fullName,
                  }}
                  messages={lead.messages}
                  threadActivities={filterLeadThreadActivities(lead.activities)}
                  onSent={() => reload({ silent: true })}
                  onAddNote={(message) => {
                    setNoteTargetMessage(message);
                    setMessagesMaximized(false);
                    setNotesMounted(true);
                    setActiveTab("internal");
                  }}
                  isActive={activeTab === "messages"}
                  framed={false}
                  className="h-full min-h-0 max-h-none flex-1"
                />
              </SlidingPane>
              {notesMounted ? (
                <SlidingPane
                  panes={LEAD_PANES}
                  pane="internal"
                  active={activeTab}
                  slideInOnMount
                >
                  <LeadInternalNotesPanel
                    leadId={lead.id}
                    referencedMessage={noteTargetMessage}
                    onClearReferencedMessage={() => setNoteTargetMessage(null)}
                    onPosted={() => reload({ silent: true })}
                    isActive={activeTab === "internal"}
                    framed={false}
                    className="h-full min-h-0 flex-1"
                  />
                </SlidingPane>
              ) : null}
              {activityMounted ? (
                <SlidingPane
                  panes={LEAD_PANES}
                  pane="activity"
                  active={activeTab}
                  slideInOnMount
                >
                  <ActivityFeed
                    activities={lead.activities}
                    messages={lead.messages}
                    leadName={
                      lead.customerName ??
                      (lead.customer
                        ? `${lead.customer.firstName} ${lead.customer.lastName}`
                        : undefined)
                    }
                    framed={false}
                    className="h-full min-h-0 flex-1"
                  />
                </SlidingPane>
              ) : null}
              {journeyMounted ? (
                <SlidingPane panes={LEAD_PANES} pane="journey" active={activeTab} slideInOnMount>
                  <LeadJourney lead={lead} className="h-full flex-1" />
                </SlidingPane>
              ) : null}
            </div>
          </CurvedContainer>
        </div>
      </div>
      )}

      {showMarkLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-(--color-tc-40)">Mark as lost</h2>
            <p className="mt-2 text-sm text-(--color-tc-30)">
              This stops nurture workflows and moves the lead to Lost.
            </p>
            <div className="mt-4 space-y-3">
              <SelectField
                label="Reason"
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
              >
                {LOST_REASON_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectField>
              <TextField
                id="lost-reason-note"
                label="Note (optional)"
                value={lostReasonNote}
                onChange={(e) => setLostReasonNote(e.target.value)}
                placeholder="Any extra context for the team"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <SecondaryButton
                type="button"
                className="w-auto"
                disabled={markingLost}
                onClick={() => {
                  setShowMarkLost(false);
                  setLostReasonNote("");
                }}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton
                type="button"
                className="w-auto px-6"
                disabled={markingLost}
                onClick={markLost}
              >
                {markingLost ? "Saving…" : "Mark as lost"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-(--color-tc-40)">Delete lead</h2>
            <p className="mt-2 text-sm text-(--color-tc-30)">
              This permanently removes the lead and its activity history. This cannot be undone.
            </p>
            <p className="mt-3 text-sm text-(--color-tc-40)">
              Type{" "}
              <span className="font-semibold">{customer?.firstName ?? "the lead's first name"}</span>{" "}
              to confirm.
            </p>
            <div className="mt-3">
              <TextField
                id="delete-lead-confirm"
                label="First name"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder={customer?.firstName ?? ""}
                autoComplete="off"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <SecondaryButton
                type="button"
                className="w-auto"
                disabled={deleting}
                onClick={() => {
                  setShowDelete(false);
                  setDeleteConfirm("");
                }}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton
                type="button"
                className="w-auto bg-red-600 px-6 hover:bg-red-700"
                disabled={
                  deleting ||
                  deleteConfirm.trim().toLowerCase() !== (customer?.firstName ?? "").trim().toLowerCase()
                }
                onClick={deleteLead}
              >
                {deleting ? "Deleting…" : "Delete lead"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={showAdvanceWorkflow}
        title="Send this step now?"
        description={
          nextStep
            ? `Send ${nextStep.detail || nextStep.label}${
                nextStep.recipient ? ` to ${nextStep.recipient}` : ""
              } now, instead of waiting.`
            : undefined
        }
        confirmLabel="Send now"
        loading={advancingWorkflow}
        error={advanceWorkflowError ?? undefined}
        onConfirm={() => void triggerNextWorkflowStep()}
        onCancel={() => {
          if (advancingWorkflow) return;
          setShowAdvanceWorkflow(false);
          setAdvanceWorkflowError(null);
        }}
      >
        <p className="text-sm text-ink-muted">
          Later steps still fire at their originally scheduled times.
        </p>
      </ConfirmModal>

      <ConfirmModal
        isOpen={Boolean(pendingSurveyType)}
        title="Change survey type?"
        description={
          lead
            ? pendingSurveyType && lead.surveyLevel
              ? `Change from ${surveyLevelLabel(lead.surveyLevel, surveyTypes)} to ${surveyLevelLabel(pendingSurveyType, surveyTypes)}?`
              : pendingSurveyType
                ? `Set survey type to ${surveyLevelLabel(pendingSurveyType, surveyTypes)}?`
                : undefined
            : undefined
        }
        confirmLabel="Change type"
        loading={savingSurveyType}
        error={surveyTypeError ?? undefined}
        onConfirm={() => void confirmSurveyTypeChange()}
        onCancel={() => {
          if (savingSurveyType) return;
          setPendingSurveyType(null);
          setSurveyTypeError(null);
        }}
      />

      <ConfirmModal
        isOpen={markWonConfirmOpen}
        title="Mark as won?"
        description={
          lead
            ? `Confirm the quote for ${customer?.firstName ?? ""} ${customer?.lastName ?? ""} — ${lead.propertyAddress}, ${lead.propertyPostcode}.`
                .replace(/\s+/g, " ")
                .trim()
            : undefined
        }
        confirmLabel="Mark as won"
        loading={markingWon}
        error={markWonError ?? undefined}
        onConfirm={() => void markWon()}
        onCancel={() => {
          if (markingWon) return;
          setMarkWonConfirmOpen(false);
          setMarkWonError(null);
        }}
      >
        <p className="mb-4 text-sm text-ink-muted">
          This records the quote as revenue and stops nurture. No email or SMS is sent, and no job is created.
        </p>
        <div className="space-y-3">
          <SurveyTypeSelect
            value={markWonSurveyLevel}
            disabled={markingWon}
            variant="new-lead"
            allowCreate
            allowManage={false}
            onCatalogChange={setSurveyTypes}
            onChange={(slug) => {
              setMarkWonSurveyLevel(slug);
              if (markWonError) setMarkWonError(null);
            }}
          />
          <div>
            <TextField
              label="Quote (£)"
              type="text"
              inputMode="decimal"
              value={markWonAmount}
              disabled={markingWon}
              autoFocus
              placeholder={lead?.quotedAmount != null ? String(lead.quotedAmount) : "0.00"}
              onChange={(e) => {
                const next = e.target.value.replace(/[^0-9.]/g, "");
                setMarkWonAmount(next);
                if (markWonError) setMarkWonError(null);
              }}
            />
            {lead?.quotedAmount != null && lead.quotedAmount > 0 ? (
              <p className="mt-1.5 text-xs text-ink-muted">
                Original quote: £{lead.quotedAmount}
                {lead.surveyLevel
                  ? ` · ${surveyLevelLabel(lead.surveyLevel, surveyTypes)}`
                  : ""}
                . Change it above if the won amount is different.
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-ink-muted">Enter the amount to record as won revenue.</p>
            )}
          </div>
        </div>
      </ConfirmModal>

      <ConfirmModal
        isOpen={moveToPaidConfirmOpen}
        title="Move to paid?"
        description={
          lead
            ? `Record a bank transfer for ${customer?.firstName ?? ""} ${customer?.lastName ?? ""} — ${lead.propertyAddress}, ${lead.propertyPostcode}.`
                .replace(/\s+/g, " ")
                .trim()
            : undefined
        }
        confirmLabel="Move to paid"
        loading={movingToPaid}
        error={moveToPaidError ?? undefined}
        onConfirm={() => void convert()}
        onCancel={() => {
          if (movingToPaid) return;
          setMoveToPaidConfirmOpen(false);
          setMoveToPaidError(null);
        }}
      >
        <p className="mb-4 text-sm text-ink-muted">
          This creates the job as paid and stops nurture.
        </p>
        <div className="space-y-3">
          <SurveyTypeSelect
            value={moveToPaidSurveyLevel}
            disabled={movingToPaid}
            variant="new-lead"
            allowCreate
            allowManage={false}
            onCatalogChange={setSurveyTypes}
            onChange={(slug) => {
              setMoveToPaidSurveyLevel(slug);
              if (moveToPaidError) setMoveToPaidError(null);
            }}
          />
          <div>
            <TextField
              label="Amount (£)"
              type="text"
              inputMode="decimal"
              value={moveToPaidAmount}
              disabled={movingToPaid}
              autoFocus
              placeholder={
                lead?.quotedAmount != null ? String(lead.quotedAmount) : "0.00"
              }
              onChange={(e) => {
                const next = e.target.value.replace(/[^0-9.]/g, "");
                setMoveToPaidAmount(next);
                if (moveToPaidError) setMoveToPaidError(null);
              }}
            />
            {lead?.quotedAmount != null && lead.quotedAmount > 0 ? (
              <p className="mt-1.5 text-xs text-ink-muted">
                Quoted: £{lead.quotedAmount}
                {lead.surveyLevel
                  ? ` · ${surveyLevelLabel(lead.surveyLevel, surveyTypes)}`
                  : ""}
              </p>
            ) : null}
          </div>
        </div>
      </ConfirmModal>

      <CrmModal
        isOpen={messagesMaximized}
        title={
          customer
            ? `Messages · ${customer.firstName} ${customer.lastName}`
            : "Messages"
        }
        onClose={() => setMessagesMaximized(false)}
        size="xl"
        fitScreen
        bodyClassName="p-0"
      >
        <LeadMessageThread
          leadId={lead.id}
          customerName={
            customer ? `${customer.firstName} ${customer.lastName}` : "Customer"
          }
          customerPhone={customer?.phone}
          emailContacts={{
            customerEmail: customer?.email,
            customerName: customer
              ? `${customer.firstName} ${customer.lastName}`
              : undefined,
            agentEmail: lead.job?.agentEmail,
            agentName: lead.job?.agentName,
            vendorEmail: lead.job?.vendorEmail,
            vendorName: lead.job?.vendorName,
            surveyorEmail: lead.job?.assignedTo?.email,
            surveyorName: lead.job?.assignedTo?.fullName,
          }}
          messages={lead.messages}
          threadActivities={filterLeadThreadActivities(lead.activities)}
          onSent={() => reload({ silent: true })}
          onAddNote={(message) => {
            setNoteTargetMessage(message);
            setMessagesMaximized(false);
            setNotesMounted(true);
            setActiveTab("internal");
          }}
          className="h-full min-h-0 max-h-none flex-1 rounded-none border-0"
        />
      </CrmModal>

      <CreateTaskModal
        isOpen={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        teamMembers={teamMembers}
        initialLead={{ id: lead.id, label: leadToTaskLabel(lead) }}
        onCreated={() => {
          toast.success("Task created");
          reload({ silent: true });
        }}
      />
      <EditLeadDetailsModal
        isOpen={editDetailsOpen}
        lead={lead}
        onClose={() => setEditDetailsOpen(false)}
        onSaved={() => {
          void reload({ silent: true }).then(() => onUpdated?.());
        }}
      />
    </>
  );

  if (embedded) {
    return <div className={contentWrapperClass}>{detailBody}</div>;
  }

  return <CrmPageContent className="!pt-3 sm:!pt-4 lg:!pt-4">{detailBody}</CrmPageContent>;
}

function LeadDetailBreadcrumb({ name, returnCampaignId }: { name?: string; returnCampaignId?: string }) {
  const leadsHref = useSyncExternalStore(subscribeLeadsHref, leadsListHref, () => DEFAULT_LEADS_HREF);
  const backHref = returnCampaignId ? `${CRM_BASE_PATH}/email-campaigns/${returnCampaignId}` : leadsHref;
  const backLabel = returnCampaignId ? "Campaign" : "Leads";

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
      <Link
        href={backHref}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-(--color-tc-30) transition-colors hover:bg-(--color-nc-10) hover:text-(--color-tc-40)"
      >
        <ArrowLeft className="size-3.5" />
        {backLabel}
      </Link>
      <ChevronRight className="size-3.5 shrink-0 text-(--color-tc-20)" aria-hidden />
      <span className="shrink-0 text-(--color-tc-30)">Active</span>
      {name ? (
        <>
          <ChevronRight className="size-3.5 shrink-0 text-(--color-tc-20)" aria-hidden />
          <span className="truncate font-medium text-(--color-tc-40)">{name}</span>
        </>
      ) : null}
    </nav>
  );
}
