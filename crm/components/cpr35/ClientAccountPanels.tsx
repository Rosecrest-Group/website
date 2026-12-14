"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cpr35Api } from "@/crm/lib/cpr35Api";
import type { CrmCompanyDetail, Customer, UserRole } from "@/crm/types";
import type { AccountTermsVersion, TermEntry } from "@/crm/types/cpr35";
import CrmPanel from "@/crm/components/ui/CrmPanel";
import CrmModal from "@/crm/components/ui/CrmModal";
import TextField from "@/crm/components/ui/TextField";
import SelectField from "@/crm/components/ui/SelectField";
import TextAreaField from "@/crm/components/ui/TextAreaField";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import FreeTagEditor from "@/crm/components/cpr35/FreeTagEditor";
import ContactSearchPicker from "@/crm/components/ui/ContactSearchPicker";
import { formatJobStageLabel } from "@/crm/lib/jobStages";
import {
  CAPACITY_OPTIONS,
  FLAG_LABELS,
  MATTER_TYPE_OPTIONS,
  canEditTerms,
  formatDate,
  labelFrom,
} from "@/crm/lib/cpr35";

const err = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

const ORG_TYPES = [
  { value: "LAW_FIRM", label: "Legal professional / law firm" },
  { value: "SOCIAL_HOUSING", label: "Social housing provider" },
  { value: "LOCAL_AUTHORITY", label: "Local authority" },
  { value: "MANAGING_AGENT", label: "Managing agent" },
  { value: "OTHER", label: "Other organisation" },
];

/** "New client account" — a permanent B2B account without going through Find Firms. */
export function NewClientAccountModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState({ legalName: "", orgType: "LAW_FIRM", companyNumber: "", domain: "", billingContactName: "", billingEmail: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const { id } = await cpr35Api.createClientAccount({
        legalName: form.legalName.trim(),
        orgType: form.orgType,
        companyNumber: form.companyNumber.trim() || undefined,
        domain: form.domain.trim() || undefined,
        billingContactName: form.billingContactName.trim() || undefined,
        billingEmail: form.billingEmail.trim() || undefined,
      });
      onClose();
      router.push(`/crm/companies/${id}`);
    } catch (e) {
      setError(err(e, "Could not create the account"));
    } finally {
      setSaving(false);
    }
  }

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <CrmModal
      isOpen={isOpen}
      title="New client account"
      description="A permanent B2B account. Each instruction becomes its own matter under it."
      onClose={onClose}
      closeDisabled={saving}
      footer={
        <div className="flex justify-end gap-2">
          <SecondaryButton type="button" className="w-auto" onClick={onClose} disabled={saving}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="button" className="w-auto px-6" onClick={() => void save()} disabled={saving || form.legalName.trim().length < 2}>
            {saving ? "Creating…" : "Create account"}
          </PrimaryButton>
        </div>
      }
    >
      <div className="space-y-3">
        <TextField label="Organisation name" value={form.legalName} onChange={set("legalName")} />
        <SelectField label="Organisation type" value={form.orgType} onChange={set("orgType")}>
          {ORG_TYPES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Company number (optional)" value={form.companyNumber} onChange={set("companyNumber")} />
          <TextField label="Email domain (optional)" value={form.domain} onChange={set("domain")} placeholder="firm.co.uk" />
          <TextField label="Billing contact" value={form.billingContactName} onChange={set("billingContactName")} />
          <TextField label="Billing email" type="email" value={form.billingEmail} onChange={set("billingEmail")} />
        </div>
        <p className="text-xs text-ink-muted">Use account tags (for example Legal Professional or Social Housing Provider) for the client category.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </CrmModal>
  );
}

/** Client status, billing contact and account tags. */
export function ClientAccountPanel({ company, role, onChanged }: { company: CrmCompanyDetail; role: UserRole | null; onChanged: () => Promise<unknown> | void }) {
  const editor = canEditTerms(role);
  const [billingName, setBillingName] = useState(company.billingContactName ?? "");
  const [billingEmail, setBillingEmail] = useState(company.billingEmail ?? "");
  const [notes, setNotes] = useState(company.accountNotes ?? "");
  const [saving, setSaving] = useState(false);

  const [formCompany, setFormCompany] = useState(company);
  if (formCompany !== company) {
    setFormCompany(company);
    setBillingName(company.billingContactName ?? "");
    setBillingEmail(company.billingEmail ?? "");
    setNotes(company.accountNotes ?? "");
  }

  async function save(extra?: Record<string, unknown>) {
    setSaving(true);
    try {
      await cpr35Api.updateClientAccount(company.id, {
        billingContactName: billingName,
        billingEmail: billingEmail,
        accountNotes: notes,
        ...extra,
      });
      toast.success("Account saved");
      await onChanged();
    } catch (e) {
      toast.error(err(e, "Could not save"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <CrmPanel title="Client account">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink">
            {company.isClient ? (
              <>Permanent client{company.clientSince ? ` since ${formatDate(company.clientSince)}` : ""}</>
            ) : (
              "Prospect — not yet a client account"
            )}
          </p>
          {editor && !company.isClient && (
            <SecondaryButton type="button" size="small" className="w-auto" disabled={saving} onClick={() => void save({ isClient: true })}>
              Make client account
            </SecondaryButton>
          )}
        </div>
        <FreeTagEditor
          label="Account tags"
          tags={company.tags}
          canEdit={editor}
          onAdd={async (p) => (await cpr35Api.addAccountTag(company.id, p)).tags}
          onRemove={async (tagId) => (await cpr35Api.removeAccountTag(company.id, tagId)).tags}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Billing contact" value={billingName} disabled={!editor} onChange={(e) => setBillingName(e.target.value)} />
          <TextField label="Billing email" type="email" value={billingEmail} disabled={!editor} onChange={(e) => setBillingEmail(e.target.value)} />
        </div>
        <TextAreaField label="Account notes" value={notes} disabled={!editor} onChange={(e) => setNotes(e.target.value)} className="min-h-16" />
        {editor && (
          <PrimaryButton type="button" className="w-auto px-6" disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : "Save account"}
          </PrimaryButton>
        )}
      </div>
    </CrmPanel>
  );
}

function emptyTerms(keys: { key: string }[]): Record<string, TermEntry> {
  return Object.fromEntries(keys.map((k) => [k.key, { agreed: false, value: "" }]));
}

const FREQUENCY = [
  { value: "", label: "Not agreed" },
  { value: "PER_INSTRUCTION", label: "Per instruction / immediate" },
  { value: "MONTH_END", label: "Month-end consolidated" },
  { value: "OTHER", label: "Other agreed arrangement" },
];

/** Agreement overview (spec §2.1) with versioned history and change reasons (spec §2.2). */
export function AccountTermsPanel({ company, onChanged }: { company: CrmCompanyDetail; onChanged: () => Promise<unknown> | void }) {
  const current = company.currentTerms;
  const [editing, setEditing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [terms, setTerms] = useState<Record<string, TermEntry>>(() => ({ ...emptyTerms(company.termKeys), ...(current?.terms ?? {}) }));
  const [meta, setMeta] = useState(() => metaFrom(current));
  const [status, setStatus] = useState<"AGREED" | "DRAFT">("AGREED");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  // The API asks for a reason whenever any earlier version exists, drafts included.
  const reasonRequired = company.termsHistory.length > 0;

  function startEdit() {
    setTerms({ ...emptyTerms(company.termKeys), ...(current?.terms ?? {}) });
    setMeta(metaFrom(current));
    setReason("");
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    try {
      await cpr35Api.saveAccountTerms(company.id, {
        status,
        terms,
        paymentTermsDays: meta.paymentTermsDays ? Number(meta.paymentTermsDays) : null,
        invoiceFrequency: meta.invoiceFrequency || null,
        effectiveFrom: meta.effectiveFrom ? new Date(`${meta.effectiveFrom}T00:00:00`).toISOString() : null,
        reviewDate: meta.reviewDate ? new Date(`${meta.reviewDate}T00:00:00`).toISOString() : null,
        expiryDate: meta.expiryDate ? new Date(`${meta.expiryDate}T00:00:00`).toISOString() : null,
        agreedWithContact: meta.agreedWithContact || null,
        contractUrl: meta.contractUrl || null,
        changeReason: reason || null,
      });
      toast.success(status === "AGREED" ? "Agreed terms saved. New matters use them from the effective date." : "Draft terms saved");
      setEditing(false);
      await onChanged();
    } catch (e) {
      toast.error(err(e, "Could not save the terms"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <CrmPanel title="Agreed terms">
      <div className="space-y-4">
        {!current ? (
          <p className="text-sm text-amber-700">No agreed terms on file. New matters will flag every term for confirmation.</p>
        ) : (
          <>
            <p className="text-xs text-ink-muted">
              Version {current.version} · {current.status.toLowerCase()} · effective {formatDate(current.effectiveFrom)}
              {current.reviewDate ? ` · review ${formatDate(current.reviewDate)}` : ""}
              {current.expiryDate ? ` · expires ${formatDate(current.expiryDate)}` : ""}
              {" · "}last updated {formatDate(current.createdAt, true)}
              {current.changedByName ? ` by ${current.changedByName}` : ""}
            </p>
            <dl className="divide-y divide-line rounded-lg border border-line">
              <TermRow label="Payment terms (days from invoice issue)" value={current.paymentTermsDays != null ? `${current.paymentTermsDays} calendar days` : null} />
              <TermRow label="Invoice frequency" value={labelFrom(FREQUENCY, current.invoiceFrequency ?? "") || null} />
              {company.termKeys.map((k) => (
                <TermRow
                  key={k.key}
                  label={k.label}
                  value={current.terms[k.key]?.agreed ? current.terms[k.key].value : null}
                  optional={k.key === "paymentTerms" || k.key === "invoiceFrequency" || k.key === "notes"}
                />
              ))}
              <TermRow label="Agreed with" value={current.agreedWithContact ?? null} optional />
              {current.contractUrl && (
                <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[14rem_1fr]">
                  <dt className="text-ink-muted">Contract</dt>
                  <dd>
                    <a href={current.contractUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline">
                      Open contract
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </>
        )}

        {company.canEditTerms && !editing && (
          <SecondaryButton type="button" size="small" className="w-auto" onClick={startEdit}>
            {current ? "Update agreed terms" : "Record agreed terms"}
          </SecondaryButton>
        )}

        {editing && (
          <div className="space-y-3 rounded-lg border border-line p-3">
            <p className="text-xs text-ink-muted">
              Leave a term blank if it is not agreed. It will be flagged for confirmation, never filled with a default charge. Changes apply
              to new instructions from the effective date; existing matters keep their snapshot.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Payment terms (calendar days)"
                type="number"
                min="0"
                value={meta.paymentTermsDays}
                onChange={(e) => setMeta((m) => ({ ...m, paymentTermsDays: e.target.value }))}
              />
              <SelectField label="Invoice frequency" value={meta.invoiceFrequency} onChange={(e) => setMeta((m) => ({ ...m, invoiceFrequency: e.target.value }))}>
                {FREQUENCY.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            </div>
            {company.termKeys.map((k) => (
              <TextAreaField
                key={k.key}
                label={k.label}
                placeholder={k.hint}
                value={terms[k.key]?.value ?? ""}
                onChange={(e) => setTerms((t) => ({ ...t, [k.key]: { agreed: e.target.value.trim().length > 0, value: e.target.value } }))}
                className="min-h-12"
              />
            ))}
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField label="Effective from" type="date" value={meta.effectiveFrom} onChange={(e) => setMeta((m) => ({ ...m, effectiveFrom: e.target.value }))} />
              <TextField label="Review date" type="date" value={meta.reviewDate} onChange={(e) => setMeta((m) => ({ ...m, reviewDate: e.target.value }))} />
              <TextField label="Expiry date" type="date" value={meta.expiryDate} onChange={(e) => setMeta((m) => ({ ...m, expiryDate: e.target.value }))} />
              <TextField label="Agreed with" value={meta.agreedWithContact} onChange={(e) => setMeta((m) => ({ ...m, agreedWithContact: e.target.value }))} />
              <TextField label="Contract link (optional)" value={meta.contractUrl} onChange={(e) => setMeta((m) => ({ ...m, contractUrl: e.target.value }))} />
              <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value as "AGREED" | "DRAFT")}>
                <option value="AGREED">Agreed</option>
                <option value="DRAFT">Draft</option>
              </SelectField>
            </div>
            <TextField
              label={reasonRequired ? "Reason or evidence for the change (required)" : "Notes on the agreement (optional)"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div className="flex gap-2">
              <PrimaryButton type="button" className="w-auto px-6" disabled={saving || (reasonRequired && !reason.trim())} onClick={() => void save()}>
                {saving ? "Saving…" : "Save terms"}
              </PrimaryButton>
              <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setEditing(false)}>
                Cancel
              </SecondaryButton>
            </div>
          </div>
        )}

        {company.termsHistory.length > 1 && (
          <div>
            <button type="button" className="text-xs text-brand hover:underline" onClick={() => setShowHistory((s) => !s)}>
              {showHistory ? "Hide" : "Show"} earlier versions ({company.termsHistory.length - 1})
            </button>
            {showHistory && (
              <ul className="mt-2 space-y-1 text-xs text-ink-muted">
                {company.termsHistory.map((h) => (
                  <li key={h.id}>
                    v{h.version} · {h.status.toLowerCase()} · {formatDate(h.createdAt, true)}
                    {h.changedByName ? ` · ${h.changedByName}` : ""}
                    {h.changeReason ? ` · ${h.changeReason}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </CrmPanel>
  );
}

function TermRow({ label, value, optional }: { label: string; value: string | null; optional?: boolean }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[14rem_1fr]">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={value ? "whitespace-pre-wrap text-ink" : optional ? "text-ink-muted" : "font-medium text-amber-700"}>
        {value ?? (optional ? "—" : "Not agreed")}
      </dd>
    </div>
  );
}

function metaFrom(t: AccountTermsVersion | null) {
  return {
    paymentTermsDays: t?.paymentTermsDays != null ? String(t.paymentTermsDays) : "",
    invoiceFrequency: t?.invoiceFrequency ?? "",
    effectiveFrom: t?.effectiveFrom?.slice(0, 10) ?? "",
    reviewDate: t?.reviewDate?.slice(0, 10) ?? "",
    expiryDate: t?.expiryDate?.slice(0, 10) ?? "",
    agreedWithContact: t?.agreedWithContact ?? "",
    contractUrl: t?.contractUrl ?? "",
  };
}

const EXISTING_CONTACT = "__existing__";
const NEW_CONTACT = "__new__";

/** The account's matters, and a new instruction under it (spec §1: one matter per instruction). */
export function AccountMattersPanel({ company, canCreate }: { company: CrmCompanyDetail; canCreate: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    // An account contact's id, EXISTING_CONTACT (search the Contacts directory) or NEW_CONTACT.
    customerId: company.contacts[0]?.id ?? EXISTING_CONTACT,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    propertyAddress: "",
    propertyPostcode: "",
    matterType: "",
    matterTypeOther: "",
    capacity: "",
    clientReference: "",
    scopeSummary: "",
  });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const [existingContact, setExistingContact] = useState<Customer | null>(null);
  const newContact = form.customerId === NEW_CONTACT;
  const searchingExisting = form.customerId === EXISTING_CONTACT;
  const contactReady = newContact
    ? Boolean(form.firstName.trim() && form.lastName.trim() && form.email.trim() && form.phone.trim())
    : searchingExisting
      ? Boolean(existingContact)
      : Boolean(form.customerId);
  const movesFromOtherCompany = Boolean(searchingExisting && existingContact?.accountId && existingContact.accountId !== company.id);

  async function create() {
    setSaving(true);
    setError(null);
    try {
      const { id } = await cpr35Api.createMatter({
        accountId: company.id,
        ...(newContact
          ? { contact: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone } }
          : { customerId: searchingExisting ? existingContact?.id : form.customerId }),
        propertyAddress: form.propertyAddress,
        propertyPostcode: form.propertyPostcode,
        matterType: form.matterType || undefined,
        matterTypeOther: form.matterType === "OTHER" ? form.matterTypeOther || undefined : undefined,
        capacity: form.capacity || undefined,
        clientReference: form.clientReference || undefined,
        scopeSummary: form.scopeSummary || undefined,
      });
      setOpen(false);
      router.push(`/crm/jobs/${id}`);
    } catch (e) {
      setError(err(e, "Could not open the matter"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <CrmPanel title={`Matters (${company.matters.length})`}>
      <div className="space-y-3">
        {company.matters.length === 0 ? (
          <p className="text-sm text-ink-muted">No matters yet.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {company.matters.map((m) => (
              <li key={m.id}>
                <Link href={`/crm/jobs/${m.id}`} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm hover:bg-sidebar">
                  <span className="font-medium text-ink">{m.jobNumber}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-muted">
                    {m.propertyAddress}
                    {m.clientReference ? ` · ref ${m.clientReference}` : ""}
                  </span>
                  <span className="text-xs text-ink">{formatJobStageLabel(m.stage, m.jobType)}</span>
                  {m.flags.slice(0, 2).map((f) => (
                    <span key={f} className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs text-amber-800">
                      {FLAG_LABELS[f] ?? f}
                    </span>
                  ))}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {canCreate && (
          <PrimaryButton type="button" className="w-auto px-6" onClick={() => setOpen(true)}>
            New CPR35 matter
          </PrimaryButton>
        )}
      </div>
      <CrmModal
        isOpen={open}
        title={`New CPR35 matter — ${company.legalName}`}
        description="Opens at Instruction Received. Accept it on the matter page to copy the agreed terms and send the acknowledgement."
        onClose={() => setOpen(false)}
        closeDisabled={saving}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" className="w-auto" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </SecondaryButton>
            <PrimaryButton
              type="button"
              className="w-auto px-6"
              onClick={() => void create()}
              disabled={saving || !form.propertyAddress.trim() || !form.propertyPostcode.trim() || !contactReady}
            >
              {saving ? "Opening…" : "Open matter"}
            </PrimaryButton>
          </div>
        }
      >
        <div className="space-y-3">
          <SelectField label="Instructing contact" value={form.customerId} onChange={set("customerId")}>
            {company.contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} {c.lastName} · {c.email}
              </option>
            ))}
            <option value={EXISTING_CONTACT}>Someone already in Contacts…</option>
            <option value={NEW_CONTACT}>Someone new…</option>
          </SelectField>
          {searchingExisting && (
            <div className="space-y-1.5">
              <ContactSearchPicker label="Find the contact" value={existingContact} onChange={setExistingContact} />
              {movesFromOtherCompany ? (
                <p className="text-xs text-amber-700">
                  This contact is attached to {existingContact?.company || "another company"}. Opening the matter moves them to {company.legalName}.
                </p>
              ) : (
                <p className="text-xs text-ink-muted">Search before adding someone new, so the same person is not added twice.</p>
              )}
            </div>
          )}
          {newContact && (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="First name" value={form.firstName} onChange={set("firstName")} />
              <TextField label="Last name" value={form.lastName} onChange={set("lastName")} />
              <TextField label="Email" type="email" value={form.email} onChange={set("email")} />
              <TextField label="Phone" value={form.phone} onChange={set("phone")} />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
            <TextField label="Property address" value={form.propertyAddress} onChange={set("propertyAddress")} />
            <TextField label="Postcode" value={form.propertyPostcode} onChange={set("propertyPostcode")} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField label="Matter type" value={form.matterType} onChange={set("matterType")}>
              <option value="">Choose…</option>
              {MATTER_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
            <SelectField label="Capacity" value={form.capacity} onChange={set("capacity")}>
              <option value="">Not set</option>
              {CAPACITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
            <TextField label="Client reference" value={form.clientReference} onChange={set("clientReference")} />
          </div>
          {form.matterType === "OTHER" && <TextField label="Dispute type" value={form.matterTypeOther} onChange={set("matterTypeOther")} />}
          <TextAreaField label="Instruction / scope" value={form.scopeSummary} onChange={set("scopeSummary")} className="min-h-20" />
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </CrmModal>
    </CrmPanel>
  );
}
