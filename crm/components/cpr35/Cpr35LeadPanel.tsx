"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/crm/lib/api";
import { cpr35Api } from "@/crm/lib/cpr35Api";
import type { CrmCompanyRow, Lead } from "@/crm/types";
import CrmPanel from "@/crm/components/ui/CrmPanel";
import SelectField from "@/crm/components/ui/SelectField";
import TextField from "@/crm/components/ui/TextField";
import TextAreaField from "@/crm/components/ui/TextAreaField";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import { MATTER_TYPE_OPTIONS } from "@/crm/lib/cpr35";

/**
 * CPR35 intake on a lead (spec §3, §5.1): matter type and the scope agreed in the enquiry
 * discussions, captured before the quote. They move onto the job when the client pays. A
 * solicitor or other organisation becomes a B2B matter under its client account instead.
 */
export default function Cpr35LeadPanel({ lead, onChanged }: { lead: Lead; onChanged: () => void }) {
  const router = useRouter();
  const [matterType, setMatterType] = useState(lead.matterType ?? "");
  const [matterTypeOther, setMatterTypeOther] = useState(lead.matterTypeOther ?? "");
  const [scope, setScope] = useState(lead.scopeSummary ?? "");
  const [saving, setSaving] = useState(false);
  const [b2bOpen, setB2bOpen] = useState(false);
  const [accounts, setAccounts] = useState<CrmCompanyRow[]>([]);
  const [accountId, setAccountId] = useState("");
  const [clientReference, setClientReference] = useState("");
  const [opening, setOpening] = useState(false);

  const sourceKey = `${lead.matterType ?? ""}|${lead.matterTypeOther ?? ""}|${lead.scopeSummary ?? ""}`;
  const [formKey, setFormKey] = useState(sourceKey);
  if (formKey !== sourceKey) {
    setFormKey(sourceKey);
    setMatterType(lead.matterType ?? "");
    setMatterTypeOther(lead.matterTypeOther ?? "");
    setScope(lead.scopeSummary ?? "");
  }

  useEffect(() => {
    if (!b2bOpen) return;
    api
      .listCompanies({ clients: "true", limit: "100" })
      .then((r) => setAccounts(r.items))
      .catch(() => setAccounts([]));
  }, [b2bOpen]);

  if (lead.jobType !== "CPR_35_REPORT") return null;
  const converted = Boolean(lead.convertedToJobId);

  async function save() {
    setSaving(true);
    try {
      await cpr35Api.updateLeadMatter(lead.id, {
        matterType: matterType || null,
        matterTypeOther: matterType === "OTHER" ? matterTypeOther : null,
        scopeSummary: scope,
      });
      toast.success("CPR35 intake saved");
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function openB2b() {
    setOpening(true);
    try {
      const { id } = await cpr35Api.openB2bMatterFromLead(lead.id, { accountId, clientReference: clientReference || undefined });
      router.push(`/crm/jobs/${id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not open the matter");
    } finally {
      setOpening(false);
    }
  }

  return (
    <CrmPanel title="CPR35 intake">
      <div className="space-y-3">
        <SelectField label="Matter type" value={matterType} onChange={(e) => setMatterType(e.target.value)} disabled={converted}>
          <option value="">Not set</option>
          {MATTER_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        {matterType === "OTHER" && (
          <TextField label="Dispute type" value={matterTypeOther} onChange={(e) => setMatterTypeOther(e.target.value)} disabled={converted} />
        )}
        <TextAreaField
          label="Scope agreed in the enquiry"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          disabled={converted}
          className="min-h-20"
        />
        <p className="text-xs text-ink-muted">
          B2C: send the quotation and payment details with the &ldquo;CPR35 B2C – Quotation and Payment (10.1)&rdquo; template. Documents are
          requested only after payment.
        </p>
        {!converted && (
          <div className="flex flex-wrap gap-2">
            <PrimaryButton type="button" className="w-auto px-5" disabled={saving} onClick={() => void save()}>
              {saving ? "Saving…" : "Save intake"}
            </PrimaryButton>
            <SecondaryButton type="button" size="small" className="w-auto" onClick={() => setB2bOpen((o) => !o)}>
              Open as B2B matter
            </SecondaryButton>
          </div>
        )}
        {b2bOpen && !converted && (
          <div className="space-y-3 rounded-lg border border-line p-3">
            <SelectField label="Client account" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              <option value="">Choose the account…</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.legalName}
                </option>
              ))}
            </SelectField>
            {accounts.length === 0 && (
              <p className="text-xs text-ink-muted">No client accounts yet. Create one in Companies → New client account.</p>
            )}
            <TextField label="Client reference" value={clientReference} onChange={(e) => setClientReference(e.target.value)} />
            <PrimaryButton type="button" className="w-auto px-5" disabled={!accountId || opening} onClick={() => void openB2b()}>
              {opening ? "Opening…" : "Open matter under this account"}
            </PrimaryButton>
          </div>
        )}
      </div>
    </CrmPanel>
  );
}
