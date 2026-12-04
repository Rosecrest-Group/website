"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/crm/lib/api";
import { CRM_BASE_PATH, LEAD_STAGE_LABELS } from "@/crm/lib/constants";
import type {
  AdminUserSummary,
  RokochatIntegrationEvent,
  RokochatIntegrationStatus,
  RokochatLeadHandling,
} from "@/crm/types";
import ConfirmModal from "@/crm/components/ui/ConfirmModal";
import CrmPanel from "@/crm/components/ui/CrmPanel";
import LoadingSpinner from "@/crm/components/ui/LoadingSpinner";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SecondaryButton from "@/crm/components/ui/SecondaryButton";
import SelectField from "@/crm/components/ui/SelectField";
import StatusPill from "@/crm/components/ui/StatusPill";
import Table, { type Column } from "@/crm/components/ui/Table";
import TextField from "@/crm/components/ui/TextField";

const START_STAGES: RokochatLeadHandling["startStage"][] = ["NEW", "FOLLOWING_UP", "IN_CONVERSATION"];

function formatWhen(value: string | null): string {
  if (!value) return "Never";
  return new Date(value).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function eventResult(event: RokochatIntegrationEvent): {
  variant: "completed" | "failed" | "pending" | "new" | "paused";
  label: string;
} {
  if (event.status === "FAILED") return { variant: "failed", label: "Failed" };
  if (event.status === "REJECTED") return { variant: "failed", label: "Rejected" };
  if (event.status !== "PROCESSED") return { variant: "pending", label: "Processing" };
  if (event.test) return { variant: "new", label: "Test" };
  if (event.action === "attached") return { variant: "paused", label: "Added to existing lead" };
  if (event.action === "updated") return { variant: "completed", label: "Lead updated" };
  return { variant: "completed", label: "Processed" };
}

function Step({ done, title, children }: { done: boolean; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 border-t border-line py-3 first:border-t-0 first:pt-0">
      <span
        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
          done ? "bg-emerald-100 text-emerald-800" : "border border-dashed border-ink-subtle"
        }`}
        aria-hidden
      >
        {done ? <Check className="size-3" strokeWidth={3} /> : null}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">
          {title}
          <span className="sr-only">{done ? " (done)" : " (to do)"}</span>
        </p>
        <div className="mt-1 text-sm text-ink-muted">{children}</div>
      </div>
    </li>
  );
}

/** Rokochat live chat: connection state, how chat leads are handled, and the latest events. */
export default function RokochatIntegrationPanel({ users }: { users: AdminUserSummary[] }) {
  const [status, setStatus] = useState<RokochatIntegrationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [replayingId, setReplayingId] = useState<string | null>(null);
  const [secretInput, setSecretInput] = useState("");
  const [secretError, setSecretError] = useState("");
  const [savingSecret, setSavingSecret] = useState(false);
  const [replacingSecret, setReplacingSecret] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const load = useCallback(() => {
    return api
      .getRokochatIntegration()
      .then((next) => {
        setStatus(next);
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(patch: Partial<RokochatLeadHandling>) {
    if (!status) return;
    const previous = status.settings;
    setStatus({ ...status, settings: { ...previous, ...patch } });
    setSaving(true);
    try {
      const settings = await api.updateRokochatLeadHandling(patch);
      setStatus((current) => (current ? { ...current, settings } : current));
      toast.success("Live chat settings saved");
    } catch (e) {
      setStatus((current) => (current ? { ...current, settings: previous } : current));
      toast.error(e instanceof Error ? e.message : "Could not save live chat settings");
    } finally {
      setSaving(false);
    }
  }

  async function saveSecret(e: FormEvent) {
    e.preventDefault();
    const value = secretInput.trim();
    if (!value.startsWith("rk_whsec_")) {
      setSecretError("A Rokochat signing secret starts with rk_whsec_. Copy it again from Rokochat.");
      return;
    }
    setSavingSecret(true);
    setSecretError("");
    try {
      const secret = await api.saveRokochatSecret(value);
      setStatus((current) => (current ? { ...current, secret, secretConfigured: secret.configured } : current));
      setSecretInput("");
      setReplacingSecret(false);
      toast.success("Signing secret saved");
    } catch (err) {
      setSecretError(err instanceof Error ? err.message : "Could not save the signing secret");
    } finally {
      setSavingSecret(false);
    }
  }

  async function removeSecret() {
    setSavingSecret(true);
    try {
      const secret = await api.removeRokochatSecret();
      setStatus((current) => (current ? { ...current, secret, secretConfigured: secret.configured } : current));
      setConfirmRemove(false);
      toast.success("Signing secret removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove the signing secret");
    } finally {
      setSavingSecret(false);
    }
  }

  async function copyUrl() {
    if (!status) return;
    await navigator.clipboard.writeText(status.webhookUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  async function replay(event: RokochatIntegrationEvent) {
    setReplayingId(event.id);
    try {
      await api.replayWebhookEvent(event.id, "safe");
      toast.success("Event replayed");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Replay failed");
    } finally {
      setReplayingId(null);
    }
  }

  const eventColumns: Column<RokochatIntegrationEvent & Record<string, unknown>>[] = [
    {
      key: "receivedAt",
      header: "Received",
      render: (value) => <span className="text-xs text-ink-muted">{formatWhen(value as string)}</span>,
    },
    {
      key: "eventType",
      header: "Event",
      render: (value) => <span className="font-mono text-xs text-ink">{(value as string | null) ?? "unknown"}</span>,
    },
    {
      key: "status",
      header: "Result",
      render: (_, row) => {
        const result = eventResult(row);
        return (
          <div className="space-y-1">
            <StatusPill variant={result.variant} label={result.label} />
            {row.error ? <p className="max-w-xs text-xs text-red-700">{row.error}</p> : null}
          </div>
        );
      },
    },
    {
      key: "leadName",
      header: "Lead",
      render: (_, row) =>
        row.leadId ? (
          <Link href={`${CRM_BASE_PATH}/leads/${row.leadId}`} className="text-sm font-medium text-brand hover:underline">
            {row.leadName || "Open lead"}
          </Link>
        ) : (
          <span className="text-sm text-ink-muted">
            {row.test ? "No lead created" : row.leadName ? `${row.leadName}, not created` : "No lead"}
          </span>
        ),
    },
    {
      key: "id",
      header: "",
      render: (_, row) =>
        row.status === "FAILED" || row.status === "REJECTED" ? (
          <SecondaryButton
            type="button"
            size="small"
            className="w-auto"
            disabled={replayingId === row.id}
            onClick={() => void replay(row)}
          >
            {replayingId === row.id ? "Replaying…" : "Replay"}
          </SecondaryButton>
        ) : null,
    },
  ];

  const connected = Boolean(status?.secretConfigured && status.lastEventAt);

  return (
    <CrmPanel title="Live chat (Rokochat)">
      {loading ? (
        <LoadingSpinner />
      ) : failed || !status ? (
        <div className="space-y-3">
          <p className="text-sm text-red-700">Could not load the live chat connection.</p>
          <SecondaryButton type="button" size="small" className="w-auto" onClick={() => void load()}>
            Try again
          </SecondaryButton>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill
              variant={connected ? "completed" : status.secretConfigured ? "pending" : "in-review"}
              label={
                connected
                  ? "Connected"
                  : status.secretConfigured
                    ? "Waiting for the first event"
                    : "Not set up"
              }
            />
            <span className="text-sm text-ink-muted">
              Chats on the website become leads here when a visitor leaves an email, whether a person or the
              AI agent was answering.
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ol className="min-w-0">
              <Step done={Boolean(status.lastEventAt)} title="Paste this address into Rokochat, Developers, Connect a CRM">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="min-w-0 break-all rounded-lg bg-sidebar px-2.5 py-1.5 font-mono text-xs text-ink">
                    {status.webhookUrl}
                  </code>
                  <SecondaryButton
                    type="button"
                    size="small"
                    className="w-auto"
                    icon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    onClick={() => void copyUrl()}
                  >
                    {copied ? "Copied" : "Copy"}
                  </SecondaryButton>
                </div>
                <p className="mt-1 text-xs">Choose &quot;Leads only&quot; as what to send.</p>
              </Step>
              <Step
                done={status.secretConfigured}
                title={status.secretConfigured ? "Signing secret is saved" : "Paste the signing secret from Rokochat"}
              >
                {status.secretConfigured && !replacingSecret ? (
                  <>
                    <p>
                      Ends in <code className="font-mono text-xs text-ink">{status.secret.lastFour}</code>
                      {status.secret.source === "server"
                        ? ", set in the server settings."
                        : status.secret.setAt
                          ? `, saved ${formatWhen(status.secret.setAt)}.`
                          : "."}{" "}
                      Events with a wrong or missing signature are refused.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <SecondaryButton
                        type="button"
                        size="small"
                        className="w-auto"
                        onClick={() => {
                          setSecretError("");
                          setReplacingSecret(true);
                        }}
                      >
                        Replace
                      </SecondaryButton>
                      {status.secret.source === "crm" ? (
                        <SecondaryButton
                          type="button"
                          size="small"
                          className="w-auto"
                          onClick={() => setConfirmRemove(true)}
                        >
                          Remove
                        </SecondaryButton>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <form onSubmit={(e) => void saveSecret(e)} className="space-y-2">
                    <p>
                      {replacingSecret
                        ? "Rotate the secret on the endpoint in Rokochat, then paste the new one here."
                        : "Rokochat shows it once, right after you add the address. Until it is saved here every event is refused."}
                    </p>
                    <div className="flex flex-wrap items-start gap-2">
                      <div className="min-w-0 flex-1 basis-56">
                        <TextField
                          id="rokochat-signing-secret"
                          type="password"
                          aria-label="Rokochat signing secret"
                          aria-invalid={secretError ? true : undefined}
                          aria-describedby={secretError ? "rokochat-signing-secret-error" : undefined}
                          autoComplete="off"
                          spellCheck={false}
                          placeholder="rk_whsec_..."
                          className="font-mono"
                          value={secretInput}
                          disabled={savingSecret}
                          onChange={(e) => {
                            setSecretInput(e.target.value);
                            setSecretError("");
                          }}
                        />
                      </div>
                      <PrimaryButton type="submit" className="w-auto" disabled={savingSecret || !secretInput.trim()}>
                        {savingSecret ? "Saving…" : "Save secret"}
                      </PrimaryButton>
                      {replacingSecret ? (
                        <SecondaryButton
                          type="button"
                          className="w-auto"
                          disabled={savingSecret}
                          onClick={() => {
                            setReplacingSecret(false);
                            setSecretInput("");
                            setSecretError("");
                          }}
                        >
                          Cancel
                        </SecondaryButton>
                      ) : null}
                    </div>
                    {secretError ? (
                      <p id="rokochat-signing-secret-error" className="text-sm text-red-700" role="alert">
                        {secretError}
                      </p>
                    ) : null}
                    <p className="text-xs">It is never shown again here, only its last four characters.</p>
                  </form>
                )}
              </Step>
              <Step
                done={Boolean(status.lastTestAt)}
                title={status.lastTestAt ? "Test lead received" : "Send a test lead from Rokochat"}
              >
                {status.lastTestAt
                  ? `${formatWhen(status.lastTestAt)}. Test leads are recorded but never create a real lead.`
                  : "Use \"Send a test lead\" on the endpoint in Rokochat. It is recorded here and never creates a real lead."}
              </Step>
            </ol>

            <div className="min-w-0 space-y-4">
              <p className="text-sm font-medium text-ink">How chat leads are handled</p>
              <SelectField
                label="New chat leads start in"
                id="rokochat-start-stage"
                value={status.settings.startStage}
                disabled={saving}
                onChange={(e) => void save({ startStage: e.target.value as RokochatLeadHandling["startStage"] })}
              >
                {START_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {LEAD_STAGE_LABELS[stage] ?? stage}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Assign to"
                id="rokochat-assign-to"
                value={status.settings.assignToUserId ?? ""}
                disabled={saving}
                onChange={(e) => void save({ assignToUserId: e.target.value || null })}
              >
                <option value="">Nobody, leave in the queue</option>
                {users
                  .filter((user) => user.isActive !== false)
                  .map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName}
                    </option>
                  ))}
              </SelectField>
              <SelectField
                label="Same person already has an open lead"
                id="rokochat-duplicates"
                value={status.settings.duplicateHandling}
                disabled={saving}
                onChange={(e) =>
                  void save({ duplicateHandling: e.target.value as RokochatLeadHandling["duplicateHandling"] })
                }
              >
                <option value="attach">Add the chat to that lead</option>
                <option value="create_and_flag">Create a new lead and flag it</option>
              </SelectField>
              <SelectField
                label={'Start the "New lead" workflow'}
                id="rokochat-workflow"
                value={status.settings.startWorkflow ? "yes" : "no"}
                disabled={saving}
                onChange={(e) => void save({ startWorkflow: e.target.value === "yes" })}
              >
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </SelectField>
              <p className="text-xs text-ink-muted">
                Every chat lead has an email. A phone number or address the visitor did not give is shown as
                &quot;To confirm&quot;, never filled with a placeholder.
              </p>
            </div>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">Recent events from Rokochat</p>
              <span className="text-xs text-ink-muted">Last event: {formatWhen(status.lastEventAt)}. Kept 90 days.</span>
            </div>
            {status.recentEvents.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Nothing received yet. Once the address and secret are in place, send a test lead from Rokochat.
              </p>
            ) : (
              <Table
                columns={eventColumns}
                data={status.recentEvents as (RokochatIntegrationEvent & Record<string, unknown>)[]}
                getRowKey={(row) => row.id}
              />
            )}
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={confirmRemove}
        title="Remove the signing secret?"
        description={
          status?.secret.source === "crm" && status.secretConfigured
            ? "Live chat leads stop arriving until a secret is saved again. Rokochat keeps retrying each one for about a day."
            : undefined
        }
        confirmLabel="Remove secret"
        danger
        loading={savingSecret}
        onConfirm={() => void removeSecret()}
        onCancel={() => setConfirmRemove(false)}
      />
    </CrmPanel>
  );
}
