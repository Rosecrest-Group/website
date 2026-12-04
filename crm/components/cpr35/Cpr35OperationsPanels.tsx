"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { cpr35Api } from "@/crm/lib/cpr35Api";
import { api } from "@/crm/lib/api";
import type { Job, JobDocument, UserRole } from "@/crm/types";
import type { JobParty } from "@/crm/types/cpr35";
import CrmPanel from "@/crm/components/ui/CrmPanel";
import TextField from "@/crm/components/ui/TextField";
import SelectField from "@/crm/components/ui/SelectField";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import ConfirmModal from "@/crm/components/ui/ConfirmModal";
import TextAreaField from "@/crm/components/ui/TextAreaField";
import {
  CHECKLIST_STATUS_OPTIONS,
  PARTY_ROLE_OPTIONS,
  formatDate,
  isOpsRole,
  labelFrom,
} from "@/crm/lib/cpr35";
import { cn } from "@/lib/utils";

type Props = { job: Job; role: UserRole | null; onChanged: () => Promise<unknown> | void };

const err = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/** Matter-type document checklist (spec §3.2, §7). */
export function Cpr35ChecklistPanel({ job, role, onChanged }: Props) {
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
    <CrmPanel title="Documents and information">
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
    </CrmPanel>
  );
}

const EMPTY_PARTY = { role: "ACCESS_CONTACT", name: "", organisation: "", email: "", phone: "", isAccessContact: true, locationLabel: "" };

/** Parties with roles, access contacts and the access arrangement (spec §4, §6.4). */
export function Cpr35PartiesPanel({ job, role, onChanged }: Props) {
  const ops = isOpsRole(role);
  const parties = job.parties ?? [];
  const [form, setForm] = useState(EMPTY_PARTY);
  const [adding, setAdding] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<JobParty | null>(null);
  const [busy, setBusy] = useState(false);

  const accessContacts = parties.filter((p) => p.isAccessContact);
  const accessNeeded = job.clientType === "B2B" || accessContacts.length > 0;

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
    <CrmPanel title="Parties and access">
      <div className="space-y-4">
        {parties.length === 0 ? (
          <p className="text-sm text-ink-muted">
            {job.clientType === "B2B"
              ? "Add the access contact and any other parties."
              : "The client is the access contact. Add a party only if someone else provides access."}
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {parties.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                <div className="min-w-[12rem] flex-1">
                  <p className="font-medium text-ink">
                    {p.name}
                    {p.organisation ? <span className="font-normal text-ink-muted"> · {p.organisation}</span> : null}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {labelFrom(PARTY_ROLE_OPTIONS, p.role)}
                    {p.isAccessContact ? " · access contact" : ""}
                    {p.locationLabel ? ` · ${p.locationLabel}` : ""}
                    {p.email ? ` · ${p.email}` : ""}
                    {p.phone ? ` · ${p.phone}` : ""}
                  </p>
                </div>
                {ops && (
                  <>
                    <label className="flex items-center gap-1.5 text-xs text-ink">
                      <input
                        type="checkbox"
                        checked={p.isAccessContact}
                        onChange={(e) => void run(() => cpr35Api.updateParty(job.id, p.id, { isAccessContact: e.target.checked }), "Could not update")}
                      />
                      Access contact
                    </label>
                    <button
                      type="button"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => setPendingDelete(p)}
                      className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {ops && !adding && (
          <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setAdding(true)}>
            Add party
          </SecondaryButton>
        )}
        {ops && adding && (
          <div className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-3">
            <SelectField
              label="Role"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value, isAccessContact: e.target.value === "ACCESS_CONTACT" || f.isAccessContact }))}
            >
              {PARTY_ROLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
            <TextField label="Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            <TextField label="Organisation" value={form.organisation} onChange={(e) => setForm((f) => ({ ...f, organisation: e.target.value }))} />
            <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            <TextField label="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            <TextField
              label="Inspection location (if several)"
              value={form.locationLabel}
              onChange={(e) => setForm((f) => ({ ...f, locationLabel: e.target.value }))}
            />
            <label className="flex items-center gap-1.5 text-sm text-ink sm:col-span-3">
              <input type="checkbox" checked={form.isAccessContact} onChange={(e) => setForm((f) => ({ ...f, isAccessContact: e.target.checked }))} />
              Provides access
            </label>
            <div className="flex gap-2 sm:col-span-3">
              <PrimaryButton
                type="button"
                className="w-auto px-6"
                disabled={busy || !form.name.trim()}
                onClick={() =>
                  void run(async () => {
                    await cpr35Api.addParty(job.id, {
                      role: form.role,
                      name: form.name.trim(),
                      organisation: form.organisation || null,
                      email: form.email || null,
                      phone: form.phone || null,
                      isAccessContact: form.isAccessContact,
                      locationLabel: form.locationLabel || null,
                      notes: null,
                    });
                    setForm(EMPTY_PARTY);
                    setAdding(false);
                  }, "Could not add the party")
                }
              >
                Save party
              </PrimaryButton>
              <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setAdding(false)}>
                Cancel
              </SecondaryButton>
            </div>
          </div>
        )}

        {accessNeeded && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-sidebar/40 px-4 py-3">
            <div className="text-sm">
              <p className="font-medium text-ink">
                Access:{" "}
                {job.accessStatus === "AGREED"
                  ? "agreed"
                  : job.accessStatus === "REQUESTED"
                    ? "requested, awaiting reply"
                    : "not yet requested"}
              </p>
              <p className="text-xs text-ink-muted">
                {job.accessStatus === "AGREED"
                  ? `Agreed ${formatDate(job.accessAgreedAt, true)}`
                  : job.accessStatus === "REQUESTED"
                    ? `Requested ${formatDate(job.accessRequestedAt, true)}. A reminder goes after 2 working days.`
                    : "The inspection cannot be booked until access is agreed. The proposed date, window and surveyor go in the request."}
              </p>
            </div>
            {ops && (
              <div className="flex gap-2">
                {job.accessStatus !== "AGREED" && (
                  <SecondaryButton
                    type="button"
                    size="small"
                    className="w-auto"
                    disabled={busy || accessContacts.length === 0}
                    title={accessContacts.length === 0 ? "Add an access contact first" : undefined}
                    onClick={() => void run(() => cpr35Api.requestAccess(job.id), "Could not send the access request", "Access request sent")}
                  >
                    {job.accessStatus === "REQUESTED" ? "Resend access request" : "Send access request"}
                  </SecondaryButton>
                )}
                {job.accessStatus !== "AGREED" && (
                  <PrimaryButton
                    type="button"
                    className="w-auto px-4"
                    disabled={busy}
                    onClick={() => void run(() => cpr35Api.accessAgreed(job.id), "Could not record access", "Access recorded as agreed")}
                  >
                    Mark access agreed
                  </PrimaryButton>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title={`Remove ${pendingDelete?.name ?? "party"}?`}
        description="The party is removed from this matter. Messages already sent stay in the history."
        confirmLabel="Remove"
        danger
        loading={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() =>
          void run(async () => {
            if (pendingDelete) await cpr35Api.deleteParty(job.id, pendingDelete.id);
            setPendingDelete(null);
          }, "Could not remove the party")
        }
      />
    </CrmPanel>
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
export function Cpr35InspectionPanel({ job, role, onChanged }: Props) {
  const ops = isOpsRole(role);
  const history = job.inspections ?? [];
  const booked = job.stage === "INSPECTION_BOOKED";
  const [mode, setMode] = useState<"cancel" | "unsuccessful" | null>(null);
  const [reason, setReason] = useState("");
  const [notifyClient, setNotifyClient] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feeDrafts, setFeeDrafts] = useState<Record<string, string>>({});
  const beforeBooking = ["PAID", "MATTER_READY", "ACCESS_REQUESTED", "ACCESS_CONFIRMED"].includes(job.stage);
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
    <CrmPanel title="Inspection">
      <div className="space-y-4">
        {beforeBooking && (
          <div className="space-y-3 rounded-lg border border-line p-3">
            <p className="text-xs text-ink-muted">
              {job.clientType === "B2B" || (job.parties ?? []).some((p) => p.isAccessContact)
                ? "Proposed date and window. They go in the access request; book once access is agreed."
                : "Date and window agreed with the client. Book the inspection once they are set."}
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <TextField
                label="Inspection date"
                type="date"
                value={proposedDate}
                disabled={!ops}
                onChange={(e) => setProposedDate(e.target.value)}
                className="w-auto"
              />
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
        {booked && (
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
          <p className="text-sm text-ink-muted">No bookings yet. Each booking, cancellation and failed access is kept here.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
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
    </CrmPanel>
  );
}
