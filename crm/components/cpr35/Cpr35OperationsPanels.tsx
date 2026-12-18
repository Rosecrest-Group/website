"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, ClipboardList, Trash2 } from "lucide-react";
import { cpr35Api } from "@/crm/lib/cpr35Api";
import { api } from "@/crm/lib/api";
import type { Job, JobDocument, UserRole } from "@/crm/types";
import { Cpr35Frame } from "@/crm/components/cpr35/Cpr35Frame";
import TextField from "@/crm/components/ui/TextField";
import SelectField from "@/crm/components/ui/SelectField";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import TextAreaField from "@/crm/components/ui/TextAreaField";
import {
  CHECKLIST_STATUS_OPTIONS,
  formatDate,
  isOpsRole,
} from "@/crm/lib/cpr35";
import { isBeforeBooking } from "@/crm/lib/cpr35Layout";
import { cn } from "@/lib/utils";

type Props = {
  job: Job;
  role: UserRole | null;
  onChanged: () => Promise<unknown> | void;
  /** Inside a Matter file row, which has its own heading. */
  bare?: boolean;
};

const err = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/** Matter-type document checklist (spec §3.2, §7). */
export function Cpr35ChecklistPanel({ job, role, onChanged, bare }: Props) {
  const ops = isOpsRole(role);
  const items = job.checklistItems ?? [];
  const documents = (job.documents ?? []) as JobDocument[];
  const [label, setLabel] = useState("");
  const [essential, setEssential] = useState(false);
  const [sending, setSending] = useState(false);

  async function run(fn: () => Promise<unknown>, fallback: string) {
    try {
      await fn();
      await onChanged();
    } catch (e) {
      toast.error(err(e, fallback));
    }
  }

  const outstanding = items.filter((i) => i.status === "REQUESTED").length;

  return (
    <Cpr35Frame title="Document checklist" icon={ClipboardList} bare={bare}>
      <div className="space-y-4">
        <p className="text-xs text-ink-muted">
          {job.matterType
            ? `${outstanding} of ${items.length} item(s) outstanding. The list follows the matter type.`
            : "Set the matter type to load its checklist."}
          {job.clientType !== "B2B" && " For B2C, documents are requested only after payment."}
        </p>
        {items.length > 0 && (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                <span className="min-w-[12rem] flex-1 text-ink">
                  {item.label}
                  {item.essential && <span className="ml-2 text-xs font-medium text-amber-700">essential</span>}
                  {item.receivedAfterInspection && <span className="ml-2 text-xs text-ink-muted">received after inspection</span>}
                </span>
                <SelectField
                  aria-label={`Status of ${item.label}`}
                  value={item.status}
                  disabled={!ops && role !== "SURVEYOR"}
                  onChange={(e) =>
                    void run(() => cpr35Api.updateChecklistItem(job.id, item.id, { status: e.target.value as never }), "Could not update")
                  }
                  className="w-auto py-1 pr-8 pl-3"
                >
                  {CHECKLIST_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </SelectField>
                {documents.length > 0 && (
                  <SelectField
                    aria-label={`Document for ${item.label}`}
                    value={item.documentId ?? ""}
                    disabled={!ops && role !== "SURVEYOR"}
                    onChange={(e) =>
                      void run(
                        () =>
                          cpr35Api.updateChecklistItem(job.id, item.id, {
                            documentId: e.target.value || null,
                            ...(e.target.value ? { status: "RECEIVED" } : {}),
                          }),
                        "Could not link the document"
                      )
                    }
                    className="w-auto max-w-[14rem] py-1 pr-8 pl-3"
                  >
                    <option value="">No document linked</option>
                    {documents.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.filename}
                      </option>
                    ))}
                  </SelectField>
                )}
                {ops && (
                  <button
                    type="button"
                    aria-label={`Remove ${item.label}`}
                    onClick={() => void run(() => cpr35Api.deleteChecklistItem(job.id, item.id), "Could not remove")}
                    className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {ops && (
          <div className="flex flex-wrap items-end gap-2">
            <TextField label="Add an item" value={label} onChange={(e) => setLabel(e.target.value)} className="min-w-[16rem]" />
            <label className="flex items-center gap-1.5 pb-2 text-sm text-ink">
              <input type="checkbox" checked={essential} onChange={(e) => setEssential(e.target.checked)} /> Essential
            </label>
            <SecondaryButton
              type="button"
              size="small"
              className="mb-0.5 w-auto"
              disabled={!label.trim()}
              onClick={() =>
                void run(async () => {
                  await cpr35Api.addChecklistItem(job.id, { label: label.trim(), essential });
                  setLabel("");
                  setEssential(false);
                }, "Could not add the item")
              }
            >
              Add
            </SecondaryButton>
            {job.matterType && (
              <SecondaryButton
                type="button"
                size="small"
                className="mb-0.5 w-auto"
                onClick={() => void run(() => cpr35Api.addChecklistItem(job.id, { loadDefaults: true }), "Could not load the list")}
              >
                Load matter-type list
              </SecondaryButton>
            )}
            {outstanding > 0 && (
              <SecondaryButton
                type="button"
                size="small"
                className="mb-0.5 ml-auto w-auto"
                disabled={sending}
                onClick={() => {
                  setSending(true);
                  void run(async () => {
                    await cpr35Api.sendOutstandingDocuments(job.id);
                    toast.success("Outstanding documents request sent");
                  }, "Could not send").finally(() => setSending(false));
                }}
              >
                {sending ? "Sending…" : "Email outstanding documents request"}
              </SecondaryButton>
            )}
          </div>
        )}
      </div>
    </Cpr35Frame>
  );
}

const INSPECTION_STATUS: Record<string, string> = {
  BOOKED: "Booked",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  UNSUCCESSFUL: "Unsuccessful access",
  COMPLETED: "Completed",
};

/** Inspection confirmation, cancellation, unsuccessful access and history (spec §6.6–6.7, §8). */
export function Cpr35InspectionPanel({ job, role, onChanged, bare }: Props) {
  const ops = isOpsRole(role);
  const history = job.inspections ?? [];
  const booked = job.stage === "INSPECTION_BOOKED";
  const [mode, setMode] = useState<"cancel" | "unsuccessful" | null>(null);
  const [reason, setReason] = useState("");
  const [notifyClient, setNotifyClient] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feeDrafts, setFeeDrafts] = useState<Record<string, string>>({});
  const beforeBooking = isBeforeBooking(job.stage);
  const accessNeeded = job.clientType === "B2B" || (job.parties ?? []).some((p) => p.isAccessContact);
  const [proposedDate, setProposedDate] = useState(job.inspectionDate?.slice(0, 10) ?? "");
  const [proposedWindow, setProposedWindow] = useState(job.inspectionWindow ?? "");

  async function run(fn: () => Promise<unknown>, fallback: string, success?: string) {
    setBusy(true);
    try {
      await fn();
      if (success) toast.success(success);
      await onChanged();
    } catch (e) {
      toast.error(err(e, fallback));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Cpr35Frame title={beforeBooking && accessNeeded ? "Proposed inspection" : "Inspection"} icon={CalendarDays} bare={bare}>
      <div className="space-y-4">
        {beforeBooking && !bare && (
          <div className="space-y-3">
            <p className="text-xs text-ink-muted">
              {accessNeeded
                ? "Proposed date and window. They go in the access request; book once access is agreed."
                : "Date and window agreed with the client. Book the inspection once they are set."}
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-48">
                <TextField
                  label="Inspection date"
                  type="date"
                  value={proposedDate}
                  disabled={!ops}
                  onChange={(e) => setProposedDate(e.target.value)}
                  className="w-full"
                />
              </div>
              <SelectField
                label="Arrival window"
                value={proposedWindow}
                disabled={!ops}
                onChange={(e) => setProposedWindow(e.target.value)}
                className="w-auto"
              >
                <option value="">Not set</option>
                <option value="8am–1pm">8am–1pm</option>
                <option value="2pm–5pm">2pm–5pm</option>
                {proposedWindow && !["8am–1pm", "2pm–5pm"].includes(proposedWindow) && (
                  <option value={proposedWindow}>{proposedWindow}</option>
                )}
              </SelectField>
              {ops && (
                <SecondaryButton
                  type="button"
                  size="small"
                  className="mb-0.5 w-auto"
                  disabled={busy || !proposedDate}
                  onClick={() =>
                    void run(
                      () =>
                        api.updateJob(job.id, {
                          inspectionDate: new Date(`${proposedDate}T12:00:00.000Z`).toISOString(),
                          inspectionWindow: proposedWindow || null,
                        }),
                      "Could not save the date",
                      "Inspection date saved"
                    )
                  }
                >
                  Save date
                </SecondaryButton>
              )}
            </div>
          </div>
        )}
        {booked && !bare && (
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-xs text-ink-muted">Date</dt>
              <dd className="text-ink">{job.inspectionDate ? formatDate(job.inspectionDate) : "Not set yet"}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Arrival window</dt>
              <dd className="text-ink">{job.inspectionWindow?.trim() || "Not set yet"}</dd>
            </div>
          </dl>
        )}
        {booked && !bare && ops && job.clientType === "B2B" && !job.inspectionConfirmedAt && (
          <p className="text-xs text-amber-700">
            The client has not been emailed about this booking. Confirm inspection sends their confirmation.
          </p>
        )}
        {booked && !bare && (
          <div className="flex flex-wrap items-center gap-2">
            {ops && !job.inspectionConfirmedAt && (
              <PrimaryButton
                type="button"
                className="w-auto px-4"
                disabled={busy}
                onClick={() =>
                  void run(
                    () => cpr35Api.confirmInspection(job.id),
                    "Could not confirm",
                    job.clientType === "B2B" ? "Inspection confirmed and the client emailed" : "Inspection confirmed"
                  )
                }
              >
                Confirm inspection
              </PrimaryButton>
            )}
            {job.inspectionConfirmedAt && (
              <span className="text-sm text-emerald-700">Confirmed {formatDate(job.inspectionConfirmedAt, true)}</span>
            )}
            {ops && (
              <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setMode("cancel")}>
                Cancel or rearrange
              </SecondaryButton>
            )}
            {(ops || role === "SURVEYOR") && (
              <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setMode("unsuccessful")}>
                Record unsuccessful access
              </SecondaryButton>
            )}
          </div>
        )}
        {mode && (
          <div className="space-y-3 rounded-lg border border-line p-3">
            <TextAreaField
              label={mode === "cancel" ? "Reason the appointment is not proceeding" : "Why the inspection could not be completed"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-16"
            />
            {mode === "cancel" && (
              <label className="flex items-center gap-1.5 text-sm text-ink">
                <input type="checkbox" checked={notifyClient} onChange={(e) => setNotifyClient(e.target.checked)} />
                Email the client the rebooking notice
              </label>
            )}
            <div className="flex gap-2">
              <PrimaryButton
                type="button"
                className="w-auto px-6"
                disabled={busy || !reason.trim()}
                onClick={() =>
                  void run(
                    async () => {
                      if (mode === "cancel") await cpr35Api.cancelInspection(job.id, reason.trim(), notifyClient);
                      else await cpr35Api.unsuccessfulAccess(job.id, reason.trim());
                      setMode(null);
                      setReason("");
                    },
                    "Could not record this",
                    "Recorded. The job is back at Surveyor Assigned for rebooking."
                  )
                }
              >
                Save
              </PrimaryButton>
              <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setMode(null)}>
                Cancel
              </SecondaryButton>
            </div>
          </div>
        )}
        {history.length === 0 ? (
          bare && (
            <p className="text-sm text-ink-muted">No bookings yet. Each booking, cancellation and failed access is kept here.</p>
          )
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                <span className={cn("w-36 font-medium", h.status === "UNSUCCESSFUL" || h.status === "CANCELLED" ? "text-amber-700" : "text-ink")}>
                  {INSPECTION_STATUS[h.status] ?? h.status}
                </span>
                <span className="text-ink">
                  {formatDate(h.date)}
                  {h.arrivalWindow ? ` · ${h.arrivalWindow}` : ""}
                </span>
                {h.reason && <span className="text-ink-muted">— {h.reason}</span>}
                {h.status === "UNSUCCESSFUL" && ops && (
                  <span className="ml-auto flex items-center gap-2">
                    <input
                      aria-label="Fee decision"
                      placeholder="Fee decision"
                      value={feeDrafts[h.id] ?? h.feeDecision ?? ""}
                      onChange={(e) => setFeeDrafts((d) => ({ ...d, [h.id]: e.target.value }))}
                      className="h-8 w-48 rounded-lg border border-line bg-surface px-2 text-sm"
                    />
                    <SecondaryButton
                      type="button"
                      size="small"
                      className="w-auto"
                      disabled={busy || (feeDrafts[h.id] ?? h.feeDecision ?? "") === (h.feeDecision ?? "")}
                      onClick={() =>
                        void run(() => cpr35Api.updateInspection(job.id, h.id, { feeDecision: feeDrafts[h.id] ?? null }), "Could not save", "Fee decision saved")
                      }
                    >
                      Save
                    </SecondaryButton>
                  </span>
                )}
                {h.status === "UNSUCCESSFUL" && !ops && h.feeDecision && <span className="ml-auto text-ink-muted">Fee: {h.feeDecision}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Cpr35Frame>
  );
}
