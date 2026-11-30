"use client";

import { useEffect, useState, type SyntheticEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, ChevronDown, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/crm/lib/api";
import { getCachedCurrentUser } from "@/crm/lib/currentUserCache";
import { getListPageCache, setListPageCache } from "@/crm/lib/listPageCache";
import { canMutateLeads, canViewJobMoney } from "@/crm/lib/rbac";
import type { Job, UserRole } from "@/crm/types";
import { cn } from "@/lib/utils";
import CrmPageContent from "@/crm/components/layout/CrmPageContent";
import CrmPageHeader from "@/crm/components/layout/CrmPageHeader";
import Table, { type Column } from "@/crm/components/ui/Table";
import SelectField from "@/crm/components/ui/SelectField";
import { FLAG_LABELS, MATTER_TYPE_OPTIONS } from "@/crm/lib/cpr35";
import ActionDropdown from "@/crm/components/ui/ActionDropdown";
import StatusPill, { jobStageToPillVariant } from "@/crm/components/ui/StatusPill";
import ConfirmModal from "@/crm/components/ui/ConfirmModal";
import { formatJobStageLabel, isCompletedJobsListStage } from "@/crm/lib/jobStages";
import LoadingSpinner from "@/crm/components/ui/LoadingSpinner";

type SurveyorOption = { id: string; fullName: string };

type JobsListCache = { items: Job[]; completedItems?: Job[]; cancelledItems?: Job[] };

type CancelChoice = "job" | "money";

function stopRowClick(event: SyntheticEvent) {
  event.stopPropagation();
}

function AssignedSurveyorCell({
  job,
  surveyors,
  canAssign,
  saving,
  onAssign,
}: {
  job: Job;
  surveyors: SurveyorOption[];
  canAssign: boolean;
  saving: boolean;
  onAssign: (jobId: string, assignedToId: string) => void;
}) {
  if (!canAssign) {
    return (
      <span className="block truncate text-sm text-ink-muted">
        {job.assignedTo?.fullName ?? "Unassigned"}
      </span>
    );
  }

  const options =
    job.assignedTo && !surveyors.some((s) => s.id === job.assignedTo?.id)
      ? [{ id: job.assignedTo.id, fullName: job.assignedTo.fullName }, ...surveyors]
      : surveyors;

  return (
    <div
      onClick={stopRowClick}
      onPointerDown={stopRowClick}
      onMouseDown={stopRowClick}
      onKeyDown={stopRowClick}
    >
      <SelectField
        aria-label={`Assigned surveyor for ${job.jobNumber}`}
        value={job.assignedTo?.id ?? ""}
        disabled={saving}
        className="min-w-0 py-1.5 pl-2.5 pr-8 text-sm"
        onChange={(e) => onAssign(job.id, e.target.value)}
      >
        <option value="">Unassigned</option>
        {options.map((s) => (
          <option key={s.id} value={s.id}>
            {s.fullName}
          </option>
        ))}
      </SelectField>
    </div>
  );
}

export default function CrmJobsList({
  initialData = null,
}: {
  initialData?: JobsListCache | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const stage = searchParams.get("stage") ?? "";
  const [filters, setFilters] = useState(() => ({
    clientType: searchParams.get("clientType") ?? "",
    matterType: searchParams.get("matterType") ?? "",
    flag: searchParams.get("flag") ?? "",
    tagIds: searchParams.get("tagIds") ?? "",
    accountTagIds: searchParams.get("accountTagIds") ?? "",
  }));
  const [tagOptions, setTagOptions] = useState<{ id: string; name: string }[]>([]);
  const filtersKey = Object.values(filters).join("|");
  const filtered = filtersKey.replace(/\|/g, "") !== "";
  const seed =
    !stage && !filtered ? (initialData ?? getListPageCache<JobsListCache>("jobs:default")) : null;
  const [jobs, setJobs] = useState<Job[]>(() => seed?.items ?? []);
  const [completedJobs, setCompletedJobs] = useState<Job[]>(() => seed?.completedItems ?? []);
  const [cancelledJobs, setCancelledJobs] = useState<Job[]>(() => seed?.cancelledItems ?? []);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(() => !seed);
  const [completedOpen, setCompletedOpen] = useState(() =>
    Boolean(stage && isCompletedJobsListStage(stage)),
  );
  const [role, setRole] = useState<UserRole | null>(
    () => getCachedCurrentUser()?.role ?? null,
  );
  const [surveyors, setSurveyors] = useState<SurveyorOption[]>([]);
  const [savingJobId, setSavingJobId] = useState<string | null>(null);
  const [pendingAssign, setPendingAssign] = useState<{
    jobId: string;
    assignedToId: string;
  } | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [pendingComplete, setPendingComplete] = useState<Job | null>(null);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const [cancelledOpen, setCancelledOpen] = useState(false);
  const [pendingCancel, setPendingCancel] = useState<Job | null>(null);
  const [cancelChoice, setCancelChoice] = useState<CancelChoice | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listTags()
      .then((r) => setTagOptions(r.items))
      .catch(() => setTagOptions([]));
  }, []);

  useEffect(() => {
    api.getMe().then((me) => setRole(me.role)).catch(() => setRole(null));
    api
      .listSurveyors()
      .then((res) => setSurveyors(res.items))
      .catch(() => setSurveyors([]));
    if (seed && !stage && !filtered && seed.completedItems && seed.cancelledItems) return;
    setLoading(true);
    const params: Record<string, string> = { limit: "50", page: "1" };
    if (stage) params.stage = stage;
    for (const [key, value] of Object.entries(filters)) if (value) params[key] = value;
    Promise.all([
      api.listJobs({ ...params, section: "active" }),
      api.listJobs({ ...params, section: "completed" }),
      // Older APIs reject this section; an empty Cancelled list beats a failed page.
      api.listJobs({ ...params, section: "cancelled" }).catch(() => ({ items: [] as Job[] })),
    ])
      .then(([activeRes, completedRes, cancelledRes]) => {
        setJobs(activeRes.items);
        setCompletedJobs(completedRes.items);
        setCancelledJobs(cancelledRes.items);
        if (!stage && !filtered) {
          setListPageCache("jobs:default", {
            items: activeRes.items,
            completedItems: completedRes.items,
            cancelledItems: cancelledRes.items,
          });
        }
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, filtersKey]);

  const leadName = (job: Job) =>
    job.customer
      ? `${job.customer.firstName} ${job.customer.lastName}`.trim()
      : "";

  function matchesSearch(job: Job, q: string) {
    return (
      job.jobNumber?.toLowerCase().includes(q) ||
      leadName(job).toLowerCase().includes(q) ||
      job.assignedTo?.fullName?.toLowerCase().includes(q) ||
      job.propertyAddress?.toLowerCase().includes(q) ||
      job.propertyPostcode?.toLowerCase().includes(q) ||
      job.stage?.toLowerCase().includes(q)
    );
  }

  const q = search.trim().toLowerCase();
  const filteredActive = q ? jobs.filter((job) => matchesSearch(job, q)) : jobs;
  const filteredCompleted = q
    ? completedJobs.filter((job) => matchesSearch(job, q))
    : completedJobs;
  const filteredCancelled = q
    ? cancelledJobs.filter((job) => matchesSearch(job, q))
    : cancelledJobs;

  const showMoney = role ? canViewJobMoney(role) : false;
  const canAssign = role ? canMutateLeads(role) : false;

  useEffect(() => {
    if (stage || loading || filtered) return;
    setListPageCache("jobs:default", {
      items: jobs,
      completedItems: completedJobs,
      cancelledItems: cancelledJobs,
    });
  }, [jobs, completedJobs, cancelledJobs, stage, loading]);

  function findJob(jobId: string) {
    return (
      jobs.find((j) => j.id === jobId) ??
      completedJobs.find((j) => j.id === jobId) ??
      cancelledJobs.find((j) => j.id === jobId)
    );
  }

  function replaceJob(jobId: string, next: Job | ((current: Job) => Job)) {
    const apply = (list: Job[]) =>
      list.map((j) => {
        if (j.id !== jobId) return j;
        return typeof next === "function" ? next(j) : next;
      });
    setJobs((list) => apply(list));
    setCompletedJobs((list) => apply(list));
    setCancelledJobs((list) => apply(list));
  }

  function surveyorName(surveyorId: string) {
    if (!surveyorId) return "Unassigned";
    return (
      surveyors.find((s) => s.id === surveyorId)?.fullName ??
      findJob(pendingAssign?.jobId ?? "")?.assignedTo?.fullName ??
      "this surveyor"
    );
  }

  function requestAssignSurveyor(jobId: string, assignedToId: string) {
    const job = findJob(jobId);
    if ((job?.assignedTo?.id ?? "") === assignedToId) return;
    setAssignError(null);
    setPendingAssign({ jobId, assignedToId });
  }

  const pendingJob = pendingAssign ? findJob(pendingAssign.jobId) : undefined;
  const pendingSurveyorLabel = pendingAssign
    ? surveyorName(pendingAssign.assignedToId)
    : "surveyor";
  const replacing =
    Boolean(pendingJob?.assignedTo) &&
    pendingJob?.assignedTo?.id !== pendingAssign?.assignedToId;

  async function confirmAssignSurveyor() {
    if (!pendingAssign || savingJobId) return;
    const { jobId, assignedToId } = pendingAssign;
    const nextId = assignedToId || null;
    const nextName = nextId ? surveyorName(nextId) : null;

    setSavingJobId(jobId);
    try {
      const updated = await api.updateJob(jobId, {
        assignedToId: nextId,
        skipAssignmentTrigger: true,
      });
      replaceJob(jobId, (current) => ({
        ...current,
        assignedTo: updated.assignedTo ?? null,
      }));
      toast.success(nextId ? `Assigned ${nextName}` : "Surveyor unassigned");
      setPendingAssign(null);
      setAssignError(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not change surveyor";
      setAssignError(msg);
      toast.error(msg);
    } finally {
      setSavingJobId(null);
    }
  }

  function requestMoveToCompleted(job: Job) {
    if (isCompletedJobsListStage(job.stage, job.jobType) || savingJobId === job.id) return;
    setCompleteError(null);
    setPendingComplete(job);
  }

  async function confirmMoveToCompleted() {
    if (!pendingComplete || savingJobId) return;
    const job = pendingComplete;
    const previous = job;

    setSavingJobId(job.id);
    setJobs((list) => list.filter((j) => j.id !== job.id));
    setCompletedJobs((list) => [{ ...job, stage: "INSPECTION_COMPLETE" }, ...list]);

    try {
      const updated = await api.updateJobStage(job.id, "INSPECTION_COMPLETE", {
        skipTrigger: true,
      });
      setCompletedJobs((list) => list.map((j) => (j.id === job.id ? updated : j)));
      toast.success(`Moved ${job.jobNumber} to completed`);
      setPendingComplete(null);
      setCompleteError(null);
    } catch (e) {
      setCompletedJobs((list) => list.filter((j) => j.id !== job.id));
      setJobs((list) => [previous, ...list]);
      const msg = e instanceof Error ? e.message : "Could not move job";
      setCompleteError(msg);
      toast.error(msg);
    } finally {
      setSavingJobId(null);
    }
  }

  function requestCancelJob(job: Job) {
    if (job.stage === "CANCELLED" || savingJobId === job.id) return;
    setCancelChoice(null);
    setCancelReason("");
    setCancelError(null);
    setPendingCancel(job);
  }

  function closeCancelModal() {
    if (savingJobId) return;
    setPendingCancel(null);
    setCancelChoice(null);
    setCancelReason("");
    setCancelError(null);
  }

  async function confirmCancelJob() {
    if (!pendingCancel || savingJobId) return;
    if (!cancelChoice) {
      setCancelError("Choose what happens to the money first.");
      return;
    }
    const job = pendingCancel;
    const voidPayment = cancelChoice === "money";
    setSavingJobId(job.id);
    setCancelError(null);
    try {
      const updated = await api.cancelJob(job.id, {
        voidPayment,
        reason: cancelReason.trim() || undefined,
      });
      setJobs((list) => list.filter((j) => j.id !== job.id));
      setCompletedJobs((list) => list.filter((j) => j.id !== job.id));
      setCancelledJobs((list) => [{ ...job, ...updated }, ...list.filter((j) => j.id !== job.id)]);
      toast.success(
        voidPayment
          ? `Cancelled ${job.jobNumber} and removed its money from income`
          : `Cancelled ${job.jobNumber}`,
      );
      setPendingCancel(null);
      setCancelChoice(null);
      setCancelReason("");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not cancel job";
      setCancelError(msg);
      toast.error(msg);
    } finally {
      setSavingJobId(null);
    }
  }

  function jobColumns(opts: { showMoveAction: boolean }): Column<Job & Record<string, unknown>>[] {
    return [
      {
        key: "jobNumber",
        header: "Job #",
        width: "9.5rem",
        render: (value) => (
          <span className="text-sm font-medium text-ink tabular-nums">{value as string}</span>
        ),
      },
      {
        key: "customer",
        header: "Lead",
        className: "min-w-0 overflow-hidden",
        render: (_, row) => (
          <span className="block truncate text-sm font-medium text-ink">
            {leadName(row) || "—"}
          </span>
        ),
      },
      {
        key: "assignedTo",
        header: "Assigned to",
        className: "min-w-0 overflow-hidden",
        width: "13rem",
        render: (_, row) => (
          <AssignedSurveyorCell
            job={row}
            surveyors={surveyors}
            canAssign={canAssign}
            saving={savingJobId === row.id || pendingAssign?.jobId === row.id}
            onAssign={requestAssignSurveyor}
          />
        ),
      },
      {
        key: "propertyAddress",
        header: "Property",
        className: "min-w-0 overflow-hidden",
        render: (value) => (
          <span
            title={(value as string) || undefined}
            className="block truncate text-sm text-ink-muted"
          >
            {(value as string) || "—"}
          </span>
        ),
      },
      {
        key: "stage",
        header: "Stage",
        width: "12rem",
        render: (value, row) => (
          <span className="flex items-center gap-1.5">
            <StatusPill
              variant={jobStageToPillVariant(value as string)}
              label={formatJobStageLabel(value as string, row.jobType)}
            />
            {(row.flags?.length ?? 0) > 0 && (
              <span
                title={row.flags!.map((f) => FLAG_LABELS[f.type] ?? f.type).join(", ")}
                className="rounded-full border border-amber-200 bg-amber-50 px-1.5 text-xs font-medium text-amber-800"
              >
                {row.flags!.length}
              </span>
            )}
          </span>
        ),
      },
      ...(showMoney
        ? [
            {
              key: "agreedAmount",
              header: "Amount",
              align: "right" as const,
              width: "6.5rem",
              render: (value: unknown, row: Job & Record<string, unknown>) =>
                row.stage === "CANCELLED" && row.paymentStatus === "REFUNDED" ? (
                  <span
                    title="Removed from income"
                    className="text-sm text-ink-subtle tabular-nums line-through"
                  >
                    £{value as number}
                  </span>
                ) : (
                  <span className="text-sm font-medium text-ink tabular-nums">
                    £{value as number}
                  </span>
                ),
            } satisfies Column<Job & Record<string, unknown>>,
          ]
        : []),
      ...(opts.showMoveAction && canAssign
        ? [
            {
              key: "actions",
              header: "",
              width: "3.5rem",
              className: "w-14",
              render: (_: unknown, row: Job & Record<string, unknown>) => (
                <div onClick={stopRowClick} onPointerDown={stopRowClick} onMouseDown={stopRowClick}>
                  <ActionDropdown
                    ariaLabel={`Actions for ${row.jobNumber}`}
                    actions={[
                      {
                        id: "move-completed",
                        label: "Move to completed",
                        icon: <CheckCircle className="h-4 w-4" />,
                      },
                      {
                        id: "cancel-job",
                        label: "Cancel job",
                        icon: <XCircle className="h-4 w-4" />,
                        variant: "danger" as const,
                      },
                    ]}
                    onActionClick={(actionId) => {
                      if (actionId === "move-completed") requestMoveToCompleted(row);
                      if (actionId === "cancel-job") requestCancelJob(row);
                    }}
                  />
                </div>
              ),
            } satisfies Column<Job & Record<string, unknown>>,
          ]
        : []),
    ];
  }

  const showCompletedSection = !loading || completedJobs.length > 0;

  return (
    <CrmPageContent className="space-y-4 py-3 sm:py-4 lg:py-4">
      <CrmPageHeader compact title="Jobs" subtitle="Fulfilment pipeline" />
      <div className="flex flex-wrap items-center gap-2">
        <SelectField
          aria-label="Client type"
          variant="filter"
          className="w-auto"
          value={filters.clientType}
          onChange={(e) => setFilters((f) => ({ ...f, clientType: e.target.value }))}
        >
          <option value="">All client types</option>
          <option value="B2C">B2C</option>
          <option value="B2B">B2B</option>
        </SelectField>
        <SelectField
          aria-label="Matter type"
          variant="filter"
          className="w-auto"
          value={filters.matterType}
          onChange={(e) => setFilters((f) => ({ ...f, matterType: e.target.value }))}
        >
          <option value="">All matter types</option>
          {MATTER_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          aria-label="Matter tag"
          variant="filter"
          className="w-auto"
          value={filters.tagIds}
          onChange={(e) => setFilters((f) => ({ ...f, tagIds: e.target.value }))}
        >
          <option value="">Any matter tag</option>
          {tagOptions.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          aria-label="Client-account tag"
          variant="filter"
          className="w-auto"
          value={filters.accountTagIds}
          onChange={(e) => setFilters((f) => ({ ...f, accountTagIds: e.target.value }))}
        >
          <option value="">Any account tag</option>
          {tagOptions.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          aria-label="Flag"
          variant="filter"
          className="w-auto"
          value={filters.flag}
          onChange={(e) => setFilters((f) => ({ ...f, flag: e.target.value }))}
        >
          <option value="">Any flag</option>
          {Object.entries(FLAG_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        {filtered && (
          <button
            type="button"
            className="text-sm text-brand hover:underline"
            onClick={() => setFilters({ clientType: "", matterType: "", flag: "", tagIds: "", accountTagIds: "" })}
          >
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <Table
            title="All jobs"
            fixedLayout
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search jobs…"
            columns={jobColumns({ showMoveAction: true })}
            data={filteredActive as (Job & Record<string, unknown>)[]}
            getRowKey={(r) => r.id}
            onRowClick={(row) => router.push(`/crm/jobs/${row.id}`)}
            emptyMessage="No jobs yet — convert a lead to create one"
            totalCount={filteredActive.length}
          />

          {showCompletedSection && (
            <section className="overflow-hidden rounded-xl border border-line bg-surface">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-3 text-left sm:px-5 sm:py-4"
                onClick={() => setCompletedOpen((open) => !open)}
                aria-expanded={completedOpen}
              >
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-ink-subtle transition-transform",
                    !completedOpen && "-rotate-90",
                  )}
                  strokeWidth={1.75}
                  aria-hidden
                />
                <span className="text-base font-medium text-ink">Completed</span>
                <span className="text-sm text-ink-subtle">{filteredCompleted.length}</span>
              </button>
              {completedOpen ? (
                <Table
                  className="rounded-none border-0 border-t border-line"
                  fixedLayout
                  columns={jobColumns({ showMoveAction: false })}
                  data={filteredCompleted as (Job & Record<string, unknown>)[]}
                  getRowKey={(r) => r.id}
                  onRowClick={(row) => router.push(`/crm/jobs/${row.id}`)}
                  emptyMessage="No completed jobs"
                  totalCount={filteredCompleted.length}
                />
              ) : null}
            </section>
          )}

          {filteredCancelled.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-line bg-surface">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-3 text-left sm:px-5 sm:py-4"
                onClick={() => setCancelledOpen((open) => !open)}
                aria-expanded={cancelledOpen}
              >
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-ink-subtle transition-transform",
                    !cancelledOpen && "-rotate-90",
                  )}
                  strokeWidth={1.75}
                  aria-hidden
                />
                <span className="text-base font-medium text-ink">Cancelled</span>
                <span className="text-sm text-ink-subtle">{filteredCancelled.length}</span>
              </button>
              {cancelledOpen ? (
                <Table
                  className="rounded-none border-0 border-t border-line"
                  fixedLayout
                  columns={jobColumns({ showMoveAction: false })}
                  data={filteredCancelled as (Job & Record<string, unknown>)[]}
                  getRowKey={(r) => r.id}
                  onRowClick={(row) => router.push(`/crm/jobs/${row.id}`)}
                  emptyMessage="No cancelled jobs"
                  totalCount={filteredCancelled.length}
                />
              ) : null}
            </section>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={pendingAssign !== null}
        title={
          pendingAssign?.assignedToId === ""
            ? "Unassign surveyor?"
            : `Assign ${pendingSurveyorLabel}?`
        }
        description={
          pendingAssign?.assignedToId === ""
            ? `This removes ${pendingJob?.assignedTo?.fullName ?? "the surveyor"} from ${pendingJob?.jobNumber ?? "the job"}. No email is sent.`
            : replacing
              ? `This replaces ${pendingJob?.assignedTo?.fullName} with ${pendingSurveyorLabel} on ${pendingJob?.jobNumber ?? "the job"}. No email is sent.`
              : `This assigns ${pendingSurveyorLabel} to ${pendingJob?.jobNumber ?? "the job"}. No email is sent.`
        }
        confirmLabel={pendingAssign?.assignedToId === "" ? "Unassign" : "Assign surveyor"}
        loading={savingJobId === pendingAssign?.jobId}
        error={assignError ?? undefined}
        onConfirm={() => void confirmAssignSurveyor()}
        onCancel={() => {
          if (savingJobId) return;
          setPendingAssign(null);
          setAssignError(null);
        }}
      />

      <ConfirmModal
        isOpen={pendingComplete !== null}
        title="Move to completed?"
        description={`This sets ${pendingComplete?.jobNumber ?? "the job"} to Inspection Completed and moves it into Completed. No email is sent.`}
        confirmLabel="Move to completed"
        loading={savingJobId === pendingComplete?.id}
        error={completeError ?? undefined}
        onConfirm={() => void confirmMoveToCompleted()}
        onCancel={() => {
          if (savingJobId) return;
          setPendingComplete(null);
          setCompleteError(null);
        }}
      />
      <ConfirmModal
        isOpen={pendingCancel !== null}
        title={`Cancel ${pendingCancel?.jobNumber ?? "this job"}?`}
        description="The job moves to Cancelled. No email is sent."
        confirmLabel={cancelChoice === "money" ? "Cancel and remove income" : "Cancel job"}
        cancelLabel="Keep job"
        danger
        loading={savingJobId === pendingCancel?.id}
        error={cancelError ?? undefined}
        onConfirm={() => void confirmCancelJob()}
        onCancel={closeCancelModal}
      >
        <fieldset className="space-y-2" disabled={savingJobId === pendingCancel?.id}>
          <legend className="sr-only">What happens to the money</legend>
          {(
            [
              {
                value: "job",
                title: "Cancel the job only",
                body: `The £${pendingCancel?.agreedAmount ?? ""} still counts as income.`,
              },
              {
                value: "money",
                title: "Cancel and remove from income",
                body: `For when the client was refunded. The £${pendingCancel?.agreedAmount ?? ""} comes out of revenue.`,
              },
            ] as const
          ).map((option) => (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                cancelChoice === option.value
                  ? "border-orange-400 bg-orange-50/60"
                  : "border-line hover:bg-(--color-nc-10)",
              )}
            >
              <input
                type="radio"
                name="cancel-choice"
                value={option.value}
                checked={cancelChoice === option.value}
                onChange={() => {
                  setCancelChoice(option.value);
                  setCancelError(null);
                }}
                className="mt-1 accent-orange-600"
              />
              <span>
                <span className="block text-sm font-medium text-ink">{option.title}</span>
                <span className="block text-sm text-ink-muted">{option.body}</span>
              </span>
            </label>
          ))}
          {cancelChoice === "money" && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              If the client paid through Stripe, no refund is sent from here. Refund it in Stripe by
              hand.
            </p>
          )}
          <label className="block pt-1">
            <span className="mb-1 block text-sm text-ink-muted">Reason (optional)</span>
            <textarea
              rows={2}
              maxLength={1000}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Client pulled out of the purchase"
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-(--color-brand)"
            />
          </label>
        </fieldset>
      </ConfirmModal>
    </CrmPageContent>
  );
}
