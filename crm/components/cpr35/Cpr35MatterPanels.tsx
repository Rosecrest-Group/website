"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Flag, FolderOpen, ListChecks, ScrollText } from "lucide-react";
import { api } from "@/crm/lib/api";
import { cpr35Api } from "@/crm/lib/cpr35Api";
import type { Job, UserRole } from "@/crm/types";
import type { TermEntry } from "@/crm/types/cpr35";
import { Cpr35Frame } from "@/crm/components/cpr35/Cpr35Frame";
import TextField from "@/crm/components/ui/TextField";
import SelectField from "@/crm/components/ui/SelectField";
import TextAreaField from "@/crm/components/ui/TextAreaField";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import FreeTagEditor from "@/crm/components/cpr35/FreeTagEditor";
import {
  CAPACITY_OPTIONS,
  CONFLICTS_OPTIONS,
  FLAG_LABELS,
  MANUAL_FLAGS,
  MATTER_TYPE_OPTIONS,
  canOverrideTerms,
  flagTone,
  formatDate,
  isOpsRole,
  labelFrom,
} from "@/crm/lib/cpr35";
import { cn } from "@/lib/utils";

type Props = {
  job: Job;
  role: UserRole | null;
  onChanged: () => Promise<unknown> | void;
  /** Inside a Matter file row, which has its own heading. */
  bare?: boolean;
};

function errorText(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

/** Open exception flags beside the stage (spec §14), plus open follow-up tasks. */
export function Cpr35FlagsBar({ job, role, onChanged }: Props) {
  const open = (job.flags ?? []).filter((f) => !f.clearedAt);
  const ops = isOpsRole(role);
  const [raising, setRaising] = useState("");
  const [reason, setReason] = useState("");

  async function clear(flagId: string) {
    try {
      await cpr35Api.clearFlag(job.id, flagId);
      await onChanged();
    } catch (e) {
      toast.error(errorText(e, "Could not clear the flag"));
    }
  }

  async function raise() {
    if (!raising) return;
    try {
      await cpr35Api.raiseFlag(job.id, { type: raising, reason: reason.trim() || undefined });
      setRaising("");
      setReason("");
      await onChanged();
    } catch (e) {
      toast.error(errorText(e, "Could not raise the flag"));
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-line bg-sidebar/40 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Flag className="size-4 text-ink-muted" aria-hidden />
        {open.length === 0 ? (
          <span className="text-sm text-ink-muted">No open flags</span>
        ) : (
          open.map((f) => (
            <span
              key={f.id}
              title={f.reason ?? undefined}
              className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", flagTone(f.type))}
            >
              {FLAG_LABELS[f.type] ?? f.type}
              {ops && (
                <button type="button" className="underline-offset-2 hover:underline" onClick={() => void clear(f.id)}>
                  clear
                </button>
              )}
            </span>
          ))
        )}
        {(ops || role === "SURVEYOR") && (
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <SelectField
            aria-label="Raise a flag"
            value={raising}
            onChange={(e) => setRaising(e.target.value)}
            className="w-auto py-1 pr-8 pl-3"
          >
            <option value="">Raise a flag…</option>
            {MANUAL_FLAGS.filter((t) => ops || t === "SCOPE_CLARIFICATION_REQUIRED").map((t) => (
              <option key={t} value={t}>
                {FLAG_LABELS[t]}
              </option>
            ))}
          </SelectField>
          {raising && (
            <>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason"
                aria-label="Flag reason"
                className="h-9 min-w-[14rem] flex-1 rounded-lg border border-line bg-surface px-3 text-sm"
              />
              <SecondaryButton type="button" size="small" className="w-auto" onClick={() => void raise()}>
                Raise
              </SecondaryButton>
            </>
          )}
        </div>
        )}
      </div>
      {(job.tasks ?? []).length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
          <ListChecks className="size-4 text-ink-muted" aria-hidden />
          {job.tasks!.map((t) => (
            <Link key={t.id} href="/crm/tasks" className="text-xs text-brand hover:underline">
              {t.title}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** Classification, scope and tags (spec §3, §4). */
export function Cpr35ClassificationPanel({ job, role, onChanged, bare }: Props) {
  const ops = isOpsRole(role);
  const [form, setForm] = useState(() => formFrom(job));
  const [saving, setSaving] = useState(false);
  const [accepting, setAccepting] = useState(false);

  const [formJob, setFormJob] = useState(job);
  if (formJob !== job) {
    setFormJob(job);
    setForm(formFrom(job));
  }

  async function save() {
    setSaving(true);
    try {
      await api.updateJob(job.id, {
        clientType: form.clientType || null,
        matterType: form.matterType || null,
        matterTypeOther: form.matterType === "OTHER" ? form.matterTypeOther : null,
        capacity: form.capacity || null,
        clientReference: form.clientReference,
        scopeSummary: form.scopeSummary,
        questionsToAddress: form.questionsToAddress,
        specialInstructions: form.specialInstructions,
        conflictsCheckStatus: form.conflictsCheckStatus || null,
        documentReviewComplete: form.documentReviewComplete,
      });
      toast.success("Matter details saved");
      await onChanged();
    } catch (e) {
      toast.error(errorText(e, "Could not save"));
    } finally {
      setSaving(false);
    }
  }

  async function accept() {
    setAccepting(true);
    try {
      const r = await cpr35Api.acceptInstruction(job.id);
      const ack = r.acknowledged === false ? " (the client was already acknowledged, so no new email was sent)" : "";
      toast.success(r.matterReady ? `Instruction accepted — matter ready${ack}` : `Accepted. Still needed: ${r.gate?.message}${ack}`);
      await onChanged();
    } catch (e) {
      toast.error(errorText(e, "Could not accept the instruction"));
    } finally {
      setAccepting(false);
    }
  }

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));
  const matterTags = (job.tags ?? []).map((t) => t.tag);
  const accountTags = (job.account?.tags ?? []).map((t) => t.tag);

  return (
    <Cpr35Frame title="Matter details" icon={FolderOpen} bare={bare}>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SelectField label="Client type" value={form.clientType} onChange={set("clientType")} disabled={!ops}>
            <option value="">Not set</option>
            <option value="B2C">B2C (private client)</option>
            <option value="B2B">B2B (organisation)</option>
          </SelectField>
          <SelectField label="Matter type" value={form.matterType} onChange={set("matterType")} disabled={!ops}>
            <option value="">Not set</option>
            {MATTER_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
          <SelectField label="Capacity" value={form.capacity} onChange={set("capacity")} disabled={!ops}>
            <option value="">Not set</option>
            {CAPACITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
          <SelectField label="Conflicts check" value={form.conflictsCheckStatus} onChange={set("conflictsCheckStatus")} disabled={!ops}>
            <option value="">Not set</option>
            {CONFLICTS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
        </div>
        {form.matterType === "OTHER" && (
          <TextField label="Dispute type" value={form.matterTypeOther} onChange={set("matterTypeOther")} disabled={!ops} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Client reference" value={form.clientReference} onChange={set("clientReference")} disabled={!ops} />
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-ink">Client account</p>
            {job.account ? (
              <Link href={`/crm/companies/${job.account.id}`} className="text-sm text-brand hover:underline">
                {job.account.legalName}
              </Link>
            ) : (
              <p className="text-sm text-ink-muted">{job.clientType === "B2B" ? "Not attached" : "B2C client"}</p>
            )}
          </div>
        </div>
        <TextAreaField label="Agreed scope" value={form.scopeSummary} onChange={set("scopeSummary")} disabled={!ops} className="min-h-20" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextAreaField label="Questions / issues to address" value={form.questionsToAddress} onChange={set("questionsToAddress")} disabled={!ops} className="min-h-20" />
          <TextAreaField label="Special instructions" value={form.specialInstructions} onChange={set("specialInstructions")} disabled={!ops} className="min-h-20" />
        </div>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.documentReviewComplete}
            disabled={!ops && role !== "SURVEYOR"}
            onChange={(e) => setForm((f) => ({ ...f, documentReviewComplete: e.target.checked }))}
          />
          Supporting-document review complete
        </label>
        {ops && (
          <div className="flex flex-wrap gap-2">
            <PrimaryButton type="button" className="w-auto px-6" onClick={() => void save()} disabled={saving}>
              {saving ? "Saving…" : "Save matter details"}
            </PrimaryButton>
            {job.clientType === "B2B" && job.stage === "INSTRUCTION_RECEIVED" && (
              <SecondaryButton type="button" className="w-auto" onClick={() => void accept()} disabled={accepting}>
                {accepting ? "Accepting…" : "Accept instruction"}
              </SecondaryButton>
            )}
          </div>
        )}
        <div className="grid gap-5 border-t border-line pt-4 sm:grid-cols-2">
          <FreeTagEditor
            label="Matter tags"
            tags={matterTags}
            canEdit={ops}
            onAdd={async (p) => (await cpr35Api.addJobTag(job.id, p)).tags}
            onRemove={async (tagId) => (await cpr35Api.removeJobTag(job.id, tagId)).tags}
          />
          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">Client-account tags</p>
            <div className="flex flex-wrap gap-1.5">
              {accountTags.length === 0 ? (
                <span className="text-sm text-ink-muted">{job.account ? "None — edit them on the account" : "No account"}</span>
              ) : (
                accountTags.map((t) => (
                  <span key={t.id} className="rounded-full border border-line bg-sidebar px-2.5 py-1 text-xs font-medium text-ink">
                    {t.name}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
        <dl className="grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-4">
          <Meta label="Instruction received" value={formatDate(job.instructionReceivedAt ?? job.createdAt)} />
          <Meta label="Inspection completed" value={formatDate(job.inspectionCompletedAt, true)} />
          <Meta label="Internal deadline (T+7)" value={formatDate(job.reportInternalDeadline)} />
          <Meta label="Client deadline (T+10)" value={formatDate(job.reportClientDeadline)} />
        </dl>
        {(job.parentJob || (job.linkedJobs ?? []).length > 0) && (
          <div className="flex flex-wrap gap-3 border-t border-line pt-3 text-sm">
            {job.parentJob && (
              <span>
                Further work from{" "}
                <Link className="text-brand hover:underline" href={`/crm/jobs/${job.parentJob.id}`}>
                  {job.parentJob.jobNumber}
                </Link>
              </span>
            )}
            {(job.linkedJobs ?? []).map((l) => (
              <Link key={l.id} className="text-brand hover:underline" href={`/crm/jobs/${l.id}`}>
                Linked matter {l.jobNumber}
              </Link>
            ))}
          </div>
        )}
      </div>
    </Cpr35Frame>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-ink">{value}</dd>
    </div>
  );
}

function formFrom(job: Job) {
  return {
    clientType: job.clientType ?? "",
    matterType: job.matterType ?? "",
    matterTypeOther: job.matterTypeOther ?? "",
    capacity: job.capacity ?? "",
    clientReference: job.clientReference ?? "",
    scopeSummary: job.scopeSummary ?? "",
    questionsToAddress: job.questionsToAddress ?? "",
    specialInstructions: job.specialInstructions ?? "",
    conflictsCheckStatus: job.conflictsCheckStatus ?? "",
    documentReviewComplete: Boolean(job.documentReviewComplete),
  };
}

const TERM_LABELS: Record<string, string> = {
  paymentTerms: "Payment terms: bespoke basis or exceptions",
  invoiceFrequency: "Invoice timing details",
  agreedFees: "Agreed fees",
  travelCosts: "Travel costs",
  noAccessFee: "No-access fee",
  revisitTerms: "Revisit terms",
  cancellationTerms: "Cancellation terms",
  billingArrangement: "Billing arrangement",
  otherRequirements: "Other agreed requirements",
  notes: "Notes",
};

/** B2B: the terms agreed for this matter beside the account's current overview (spec §2.2). */
export function Cpr35TermsPanel({ job, role, onChanged, bare }: Props) {
  const snapshot = job.termsSnapshot;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, TermEntry>>({});
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  if (job.clientType !== "B2B") return null;
  const base = snapshot?.terms ?? {};
  const effective: Record<string, TermEntry> = { ...base, ...(job.termsOverride ?? {}) };

  async function saveOverride() {
    setSaving(true);
    try {
      await cpr35Api.overrideTerms(job.id, draft, reason);
      setEditing(false);
      setReason("");
      toast.success("Matter terms override saved");
      await onChanged();
    } catch (e) {
      toast.error(errorText(e, "Could not save the override"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Cpr35Frame title="Agreed terms" icon={ScrollText} bare={bare}>
      {!snapshot ? (
        <p className="text-sm text-ink-muted">
          Accept the instruction to copy the account&rsquo;s current agreed terms onto this matter.
        </p>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-ink-muted">
            Copied {formatDate(job.termsSnapshotAt, true)} from{" "}
            {snapshot.version ? `account terms v${snapshot.version}` : "an account with no agreed terms on file"}.{" "}
            {job.account && (
              <Link href={`/crm/companies/${job.account.id}`} className="text-brand hover:underline">
                View the account&rsquo;s current terms
              </Link>
            )}
          </p>
          <dl className="divide-y divide-line rounded-lg border border-line">
            <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[12rem_1fr]">
              <dt className="text-ink-muted">Payment terms</dt>
              <dd className={snapshot.paymentTermsDays != null ? "text-ink" : "font-medium text-amber-700"}>
                {snapshot.paymentTermsDays != null
                  ? `${snapshot.paymentTermsDays} calendar days from invoice issue`
                  : "Not agreed — confirm before relying on it"}
              </dd>
            </div>
            <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[12rem_1fr]">
              <dt className="text-ink-muted">Invoice frequency</dt>
              <dd className={snapshot.invoiceFrequency ? "text-ink" : "font-medium text-amber-700"}>
                {snapshot.invoiceFrequency
                  ? ({ PER_INSTRUCTION: "Per instruction", MONTH_END: "Month-end consolidated", OTHER: "Other agreed arrangement" } as Record<string, string>)[
                      snapshot.invoiceFrequency
                    ] ?? snapshot.invoiceFrequency
                  : "Not agreed — confirm before relying on it"}
              </dd>
            </div>
            {Object.keys(TERM_LABELS).map((key) => {
              const entry = effective[key];
              const overridden = Boolean(job.termsOverride?.[key]);
              return (
                <div key={key} className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[12rem_1fr]">
                  <dt className="text-ink-muted">
                    {TERM_LABELS[key]}
                    {overridden && <span className="ml-1 text-xs text-brand">(matter override)</span>}
                  </dt>
                  <dd className={entry?.agreed ? "text-ink" : key === "paymentTerms" || key === "invoiceFrequency" || key === "notes" ? "text-ink-muted" : "font-medium text-amber-700"}>
                    {entry?.agreed
                      ? entry.value
                      : key === "paymentTerms" || key === "invoiceFrequency" || key === "notes"
                        ? "None recorded"
                        : "Not agreed — confirm before relying on it"}
                  </dd>
                </div>
              );
            })}
          </dl>
          {job.termsOverrideReason && (
            <p className="text-xs text-ink-muted">
              Override reason: {job.termsOverrideReason} ({formatDate(job.termsOverrideAt, true)})
            </p>
          )}
          {canOverrideTerms(role) && !editing && (
            <SecondaryButton
              type="button"
              size="small"
              className="w-auto"
              onClick={() => {
                setDraft({ ...(job.termsOverride ?? {}) });
                setEditing(true);
              }}
            >
              Override terms for this matter
            </SecondaryButton>
          )}
          {editing && (
            <div className="space-y-3 rounded-lg border border-line p-3">
              {Object.keys(TERM_LABELS).map((key) => {
                const value = draft[key]?.value ?? effective[key]?.value ?? "";
                return (
                  <TextField
                    key={key}
                    label={TERM_LABELS[key]}
                    value={value}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, [key]: { agreed: e.target.value.trim().length > 0, value: e.target.value } }))
                    }
                  />
                );
              })}
              <TextField label="Reason for the override" value={reason} onChange={(e) => setReason(e.target.value)} />
              <div className="flex gap-2">
                <PrimaryButton type="button" className="w-auto px-6" disabled={saving || reason.trim().length < 3} onClick={() => void saveOverride()}>
                  {saving ? "Saving…" : "Save override"}
                </PrimaryButton>
                <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setEditing(false)}>
                  Cancel
                </SecondaryButton>
              </div>
            </div>
          )}
        </div>
      )}
    </Cpr35Frame>
  );
}

export { labelFrom };
