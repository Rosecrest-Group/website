"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { KeyRound, Pencil, Trash2, Users } from "lucide-react";
import { cpr35Api } from "@/crm/lib/cpr35Api";
import type { Job, UserRole } from "@/crm/types";
import type { JobParty } from "@/crm/types/cpr35";
import { Cpr35Frame } from "@/crm/components/cpr35/Cpr35Frame";
import TextField from "@/crm/components/ui/TextField";
import SelectField from "@/crm/components/ui/SelectField";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import ConfirmModal from "@/crm/components/ui/ConfirmModal";
import { PARTY_ROLE_OPTIONS, formatDate, isOpsRole, labelFrom } from "@/crm/lib/cpr35";
import { isBeforeBooking, missingForAccessRequest } from "@/crm/lib/cpr35Layout";

type Props = { job: Job; role: UserRole | null; onChanged: () => Promise<unknown> | void };

const err = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

function useRun(onChanged: Props["onChanged"]) {
  const [busy, setBusy] = useState(false);
  /** Resolves true when the call worked, so callers close forms only then. */
  async function run(fn: () => Promise<unknown>, fallback: string, success?: string): Promise<boolean> {
    setBusy(true);
    try {
      await fn();
      if (success) toast.success(success);
      await onChanged();
      return true;
    } catch (e) {
      toast.error(err(e, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

/** Add or edit one party. `forAccess` fixes "provides access" on and drops the tick box. */
function PartyForm({
  job,
  party,
  forAccess = false,
  saveLabel,
  onChanged,
  onClose,
}: {
  job: Job;
  party?: JobParty;
  forAccess?: boolean;
  saveLabel: string;
  onChanged: Props["onChanged"];
  onClose?: () => void;
}) {
  const id = useId();
  const { busy, run } = useRun(onChanged);
  const [form, setForm] = useState({
    role: party?.role ?? "",
    name: party?.name ?? "",
    organisation: party?.organisation ?? "",
    email: party?.email ?? "",
    phone: party?.phone ?? "",
    isAccessContact: forAccess || Boolean(party?.isAccessContact),
    locationLabel: party?.locationLabel ?? "",
  });
  const set = (key: "name" | "organisation" | "email" | "phone" | "locationLabel") => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save() {
    const payload = {
      role: form.role,
      name: form.name.trim(),
      organisation: form.organisation.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      isAccessContact: form.isAccessContact,
      locationLabel: form.locationLabel.trim() || null,
    };
    const saved = await run(
      () =>
        party
          ? cpr35Api.updateParty(job.id, party.id, payload)
          : cpr35Api.addParty(job.id, { ...payload, notes: null }),
      "Could not save the contact",
      "Contact saved"
    );
    if (saved) onClose?.();
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          id={`${id}-role`}
          label="Contact type"
          value={form.role}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              role: e.target.value,
              isAccessContact: f.isAccessContact || e.target.value === "ACCESS_CONTACT",
            }))
          }
        >
          <option value="">Choose…</option>
          {PARTY_ROLE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        <TextField id={`${id}-name`} label="Name" value={form.name} onChange={set("name")} />
        <TextField id={`${id}-email`} label="Email" type="email" value={form.email} onChange={set("email")} />
        <TextField id={`${id}-phone`} label="Phone" type="tel" value={form.phone} onChange={set("phone")} />
        <TextField id={`${id}-org`} label="Organisation (if any)" value={form.organisation} onChange={set("organisation")} />
        <TextField
          id={`${id}-location`}
          label="Inspection location (if several)"
          value={form.locationLabel}
          onChange={set("locationLabel")}
        />
      </div>
      {!forAccess && (
        <label className="flex items-center gap-1.5 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.isAccessContact}
            onChange={(e) => setForm((f) => ({ ...f, isAccessContact: e.target.checked }))}
          />
          Provides access
        </label>
      )}
      <div className="flex gap-2">
        <PrimaryButton
          type="button"
          className="w-auto px-6"
          disabled={busy || !form.role || !form.name.trim()}
          onClick={() => void save()}
        >
          {busy ? "Saving…" : saveLabel}
        </PrimaryButton>
        {onClose && (
          <SecondaryButton type="button" size="small" className="w-auto" disabled={busy} onClick={onClose}>
            Cancel
          </SecondaryButton>
        )}
      </div>
    </div>
  );
}

function PartyRow({
  job,
  party,
  ops,
  forAccess,
  onChanged,
}: {
  job: Job;
  party: JobParty;
  ops: boolean;
  forAccess?: boolean;
  onChanged: Props["onChanged"];
}) {
  const { busy, run } = useRun(onChanged);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (editing) {
    return (
      <li className="px-3 py-3">
        <PartyForm
          job={job}
          party={party}
          forAccess={forAccess}
          saveLabel="Save contact"
          onChanged={onChanged}
          onClose={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="flex items-start gap-3 px-3 py-2.5 text-sm">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-medium text-ink">
          {party.name}
          {party.organisation ? <span className="font-normal text-ink-muted"> · {party.organisation}</span> : null}
        </p>
        <p className="text-xs text-ink-muted">
          {labelFrom(PARTY_ROLE_OPTIONS, party.role)}
          {!forAccess && party.isAccessContact ? " · provides access" : ""}
          {party.locationLabel ? ` · ${party.locationLabel}` : ""}
        </p>
        {(party.email || party.phone) && (
          <p className="break-words text-xs text-ink-muted">{[party.email, party.phone].filter(Boolean).join(" · ")}</p>
        )}
        {party.isAccessContact && !party.email && !party.phone && (
          <p className="text-xs text-amber-700">No email or phone, so an access request cannot reach them.</p>
        )}
      </div>
      {ops && (
        <div className="flex shrink-0">
          <button
            type="button"
            aria-label={`Edit ${party.name}`}
            onClick={() => setEditing(true)}
            className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-sidebar hover:text-ink"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Remove ${party.name}`}
            onClick={() => setDeleting(true)}
            className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      )}
      <ConfirmModal
        isOpen={deleting}
        title={`Remove ${party.name}?`}
        description="The party is removed from this matter. Messages already sent stay in the history."
        confirmLabel="Remove"
        danger
        loading={busy}
        onCancel={() => setDeleting(false)}
        onConfirm={() =>
          void run(() => cpr35Api.deleteParty(job.id, party.id), "Could not remove the party").then(() => setDeleting(false))
        }
      />
    </li>
  );
}

/** Who lets the surveyor in: the CPR35 counterpart of "Estate agent / vendor" on Level 1-3 jobs. */
export function Cpr35AccessSection({ job, role, onChanged }: Props) {
  const ops = isOpsRole(role);
  const { busy, run } = useRun(onChanged);
  const [adding, setAdding] = useState(false);
  const parties = job.parties ?? [];
  const contacts = parties.filter((p) => p.isAccessContact);
  const others = parties.filter((p) => !p.isAccessContact);
  const b2b = job.clientType === "B2B";
  const mustAdd = b2b && contacts.length === 0;

  return (
    <Cpr35Frame title="Who gives access" hint="Tenant, occupier, agent or anyone else who lets the surveyor in" icon={KeyRound}>
      {contacts.length > 0 ? (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {contacts.map((p) => (
            <PartyRow key={p.id} job={job} party={p} ops={ops} forAccess onChanged={onChanged} />
          ))}
        </ul>
      ) : (
        !(ops && mustAdd) && (
          <p className="text-sm text-ink">
            {b2b ? "No access contact added yet." : "The client gives access, unless you add someone else."}
          </p>
        )
      )}

      {ops && others.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink-muted">Already on this matter:</span>
          {others.map((p) => (
            <SecondaryButton
              key={p.id}
              type="button"
              size="small"
              className="w-auto"
              disabled={busy}
              onClick={() =>
                void run(() => cpr35Api.updateParty(job.id, p.id, { isAccessContact: true }), "Could not update the contact")
              }
            >
              Use {p.name}
            </SecondaryButton>
          ))}
        </div>
      )}

      {ops &&
        (adding || mustAdd ? (
          <PartyForm
            job={job}
            forAccess
            saveLabel="Save contact"
            onChanged={onChanged}
            onClose={mustAdd ? undefined : () => setAdding(false)}
          />
        ) : (
          <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setAdding(true)}>
            {contacts.length > 0 ? "Add another contact" : "Add tenant or other contact"}
          </SecondaryButton>
        ))}
    </Cpr35Frame>
  );
}

/** Access status and its two actions, in the place Level 1-3 jobs have "Request Access". */
export function Cpr35AccessActions({ job, role, onChanged }: Props) {
  const ops = isOpsRole(role);
  const { busy, run } = useRun(onChanged);
  const [confirming, setConfirming] = useState<"request" | "agreed" | null>(null);
  const contacts = (job.parties ?? []).filter((p) => p.isAccessContact);
  const agreed = job.accessStatus === "AGREED";
  const requested = job.accessStatus === "REQUESTED";
  const arranging = isBeforeBooking(job.stage);
  const missing = missingForAccessRequest(job);

  if (job.clientType !== "B2B" && contacts.length === 0) return null;

  const sendRequest = () =>
    run(() => cpr35Api.requestAccess(job.id), "Could not send the access request", "Access request sent");
  const markAgreed = () => run(() => cpr35Api.accessAgreed(job.id), "Could not record access", "Access recorded as agreed");

  const status = agreed
    ? `Access agreed ${formatDate(job.accessAgreedAt, true)}`
    : requested
      ? "Access requested, awaiting reply"
      : "Access not requested yet";
  const detail = agreed
    ? job.accessRequestedAt
      ? `Request sent ${formatDate(job.accessRequestedAt, true)}.`
      : "No access request has been sent from the CRM."
    : requested
      ? `Requested ${formatDate(job.accessRequestedAt, true)}. A reminder goes after 2 working days.`
      : "Adding a contact does not email them. The inspection cannot be booked until access is agreed.";

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className={agreed ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-ink"}>{status}</p>
        <p className="text-xs text-ink-muted">{detail}</p>
        {ops && arranging && missing.length > 0 && (
          <p className="text-xs text-amber-700">To send the access request, {missing.join(" and ")}.</p>
        )}
        {ops && arranging && missing.length === 0 && !job.assignedTo && (
          <p className="text-xs text-amber-700">The request names the surveyor, and none is assigned yet.</p>
        )}
      </div>
      {ops && arranging && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {!agreed && (
            <SecondaryButton
              type="button"
              size="small"
              className="w-auto"
              disabled={busy}
              onClick={() => (contacts.length === 0 ? setConfirming("agreed") : void markAgreed())}
            >
              Mark access agreed
            </SecondaryButton>
          )}
          <PrimaryButton
            type="button"
            className="w-auto px-6"
            disabled={busy || missing.length > 0}
            onClick={() => (agreed ? setConfirming("request") : void sendRequest())}
          >
            {job.accessRequestedAt ? "Resend access request" : "Send access request"}
          </PrimaryButton>
        </div>
      )}
      <ConfirmModal
        isOpen={confirming !== null}
        title={confirming === "request" ? "Send the access request?" : "Mark access agreed?"}
        description={
          confirming === "request"
            ? `Access is marked as agreed. Sending the request to ${contacts.map((c) => c.name).join(", ")} puts it back to awaiting reply, so mark it agreed again once they confirm.`
            : "No access contact has been added, so nobody has been sent an access request."
        }
        confirmLabel={confirming === "request" ? "Send access request" : "Mark access agreed"}
        loading={busy}
        onCancel={() => setConfirming(null)}
        onConfirm={() => void (confirming === "request" ? sendRequest() : markAgreed()).then(() => setConfirming(null))}
      />
    </div>
  );
}

/** Everyone on the matter, whether or not they give access (spec §4). */
export function Cpr35PartiesPanel({ job, role, onChanged, bare }: Props & { bare?: boolean }) {
  const ops = isOpsRole(role);
  const parties = job.parties ?? [];
  const [adding, setAdding] = useState(false);

  return (
    <Cpr35Frame title="Parties" icon={Users} bare={bare}>
      <div className="space-y-4">
        {parties.length === 0 ? (
          <p className="text-sm text-ink-muted">No parties added yet.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {parties.map((p) => (
              <PartyRow key={p.id} job={job} party={p} ops={ops} onChanged={onChanged} />
            ))}
          </ul>
        )}
        {ops &&
          (adding ? (
            <PartyForm job={job} saveLabel="Save party" onChanged={onChanged} onClose={() => setAdding(false)} />
          ) : (
            <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setAdding(true)}>
              Add party
            </SecondaryButton>
          ))}
      </div>
    </Cpr35Frame>
  );
}
