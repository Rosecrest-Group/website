"use client";

import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { cpr35Api, type Cpr35Message } from "@/crm/lib/cpr35Api";
import CrmPanel from "@/crm/components/ui/CrmPanel";
import { formatDate } from "@/crm/lib/cpr35";
import { cn } from "@/lib/utils";

/**
 * Every email and SMS on the matter, including replies from solicitors and other parties who
 * have no lead (so they never appear in the client inbox). Files attached to replies are filed
 * under Documents.
 */
export default function Cpr35CorrespondencePanel({ jobId, refreshKey }: { jobId: string; refreshKey?: unknown }) {
  const [items, setItems] = useState<Cpr35Message[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    cpr35Api
      .messages(jobId)
      .then((r) => {
        if (!cancelled) {
          setItems(r.items);
          setError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load correspondence");
      });
    return () => {
      cancelled = true;
    };
  }, [jobId, refreshKey]);

  return (
    <CrmPanel title="Correspondence">
      {error && <p className="text-sm text-orange-700">{error}</p>}
      {!items ? (
        !error && <p className="text-sm text-ink-muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-ink-muted">No emails or texts on this matter yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {items.map((m) => {
            const inbound = m.direction === "INBOUND";
            const expanded = open === m.id;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : m.id)}
                  aria-expanded={expanded}
                  className="flex w-full items-start gap-3 px-3 py-2 text-left text-sm hover:bg-sidebar"
                >
                  {inbound ? (
                    <ArrowDownLeft className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-label="Received" />
                  ) : (
                    <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-brand" aria-label="Sent" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">
                      {m.subject || (m.channel === "SMS" ? "Text message" : "(no subject)")}
                    </span>
                    <span className="block truncate text-xs text-ink-muted">
                      {inbound ? `From ${m.fromAddress}` : `To ${m.toAddress}`} · {m.channel === "SMS" ? "SMS" : "Email"}
                      {m.status === "FAILED" ? " · failed" : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-ink-muted">{formatDate(m.sentAt ?? m.createdAt, true)}</span>
                </button>
                {expanded && (
                  <p className={cn("whitespace-pre-wrap px-10 pb-3 text-sm text-ink", !m.preview && "text-ink-muted")}>
                    {m.preview || "No text"}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </CrmPanel>
  );
}
