"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/crm/lib/api";
import { cpr35Api } from "@/crm/lib/cpr35Api";
import type { Cpr35Summary } from "@/crm/types/cpr35";
import CrmPageContent from "@/crm/components/layout/CrmPageContent";
import CrmPageHeader from "@/crm/components/layout/CrmPageHeader";
import CrmPanel from "@/crm/components/ui/CrmPanel";
import SelectField from "@/crm/components/ui/SelectField";
import StatsCard from "@/crm/components/admin/StatsCard";
import LoadingSpinner from "@/crm/components/ui/LoadingSpinner";
import { formatJobStageLabel } from "@/crm/lib/jobStages";
import { MATTER_TYPE_OPTIONS, formatDate } from "@/crm/lib/cpr35";

/** CPR35 reporting: client type, matter type, tags, deadlines and open exceptions (spec §3.1.1). */
export default function Cpr35Dashboard() {
  const [data, setData] = useState<Cpr35Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ clientType: "", matterType: "", tagIds: "", accountTagIds: "" });
  const [tags, setTags] = useState<{ id: string; name: string }[]>([]);
  const key = Object.values(filters).join("|");

  useEffect(() => {
    api
      .listTags()
      .then((r) => setTags(r.items))
      .catch(() => setTags([]));
  }, []);

  useEffect(() => {
    const params: Record<string, string> = {};
    for (const [k, v] of Object.entries(filters)) if (v) params[k] = v;
    cpr35Api
      .summary(params)
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = (k: keyof typeof filters) => (e: { target: { value: string } }) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const jobsLink = (extra: Record<string, string>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...extra })) if (v) params.set(k, v);
    return `/crm/jobs${params.toString() ? `?${params}` : ""}`;
  };

  return (
    <CrmPageContent>
      <CrmPageHeader title="CPR35 matters" subtitle="By client type, matter type, tags and deadline" />
      <div className="flex flex-wrap gap-2">
        <SelectField aria-label="Client type" variant="filter" className="w-auto" value={filters.clientType} onChange={set("clientType")}>
          <option value="">All client types</option>
          <option value="B2C">B2C</option>
          <option value="B2B">B2B</option>
        </SelectField>
        <SelectField aria-label="Matter type" variant="filter" className="w-auto" value={filters.matterType} onChange={set("matterType")}>
          <option value="">All matter types</option>
          {MATTER_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        <SelectField aria-label="Matter tag" variant="filter" className="w-auto" value={filters.tagIds} onChange={set("tagIds")}>
          <option value="">Any matter tag</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField aria-label="Client-account tag" variant="filter" className="w-auto" value={filters.accountTagIds} onChange={set("accountTagIds")}>
          <option value="">Any account tag</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>
      </div>
      {error && <p className="text-sm text-orange-700">{error}</p>}
      {!data ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatsCard title="Matters" value={String(data.total)} subtitle="Open and closed, excluding cancelled" />
            <StatsCard title="On track" value={String(data.deadline.onTrack)} subtitle="Report clock running" />
            <StatsCard title="At risk" value={String(data.deadline.atRisk)} subtitle="Client deadline close or internal missed" />
            <StatsCard title="Overdue" value={String(data.deadline.overdue)} subtitle="Past the T+10 client deadline" />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <CountList title="Client type" rows={data.byClientType.map((r) => ({ label: r.label, value: r.value }))} />
            <CountList title="Matter type" rows={data.byMatterType.map((r) => ({ label: r.label, value: r.value }))} />
            <CountList
              title="Stage"
              rows={data.byStage.map((r) => ({ label: formatJobStageLabel(r.key, "CPR_35_REPORT"), value: r.value }))}
            />
            <CountList title="Open flags" rows={data.byFlag.map((r) => ({ label: r.label, value: r.value, href: jobsLink({ flag: r.key }) }))} />
            <CountList title="Matter tags" rows={data.matterTags.map((r) => ({ label: r.name, value: r.value }))} />
            <CountList title="Client-account tags" rows={data.accountTags.map((r) => ({ label: r.name, value: r.value }))} />
          </div>
          <CrmPanel title="Reports issued">
            <p className="text-sm text-ink">
              {data.deadline.submittedOnTime} within the client deadline · {data.deadline.submittedLate} late ·{" "}
              {data.deadline.notStarted} awaiting inspection
            </p>
          </CrmPanel>
          <CrmPanel title="Needs attention">
            {data.attention.length === 0 ? (
              <p className="text-sm text-ink-muted">No open matters with flags.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.attention.map((m) => (
                  <li key={m.id}>
                    <Link href={`/crm/jobs/${m.id}`} className="flex flex-wrap items-center gap-3 py-2 text-sm hover:text-brand">
                      <span className="w-32 font-medium text-ink">{m.jobNumber}</span>
                      <span className="min-w-0 flex-1 truncate text-ink-muted">
                        {m.propertyAddress}
                        {m.account ? ` · ${m.account}` : ""}
                      </span>
                      <span className="text-xs text-ink">{formatJobStageLabel(m.stage, "CPR_35_REPORT")}</span>
                      <span className="text-xs text-amber-800">{m.flags.join(", ")}</span>
                      <span className="text-xs text-ink-muted">due {formatDate(m.clientDeadline)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CrmPanel>
        </div>
      )}
    </CrmPageContent>
  );
}

function CountList({ title, rows }: { title: string; rows: { label: string; value: number; href?: string }[] }) {
  return (
    <CrmPanel title={title}>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">None</p>
      ) : (
        <ul className="space-y-1.5">
          {rows
            .slice()
            .sort((a, b) => b.value - a.value)
            .map((r) => (
              <li key={r.label} className="flex items-center justify-between gap-3 text-sm">
                {r.href ? (
                  <Link href={r.href} className="truncate text-brand hover:underline">
                    {r.label}
                  </Link>
                ) : (
                  <span className="truncate text-ink">{r.label}</span>
                )}
                <span className="tabular-nums text-ink">{r.value}</span>
              </li>
            ))}
        </ul>
      )}
    </CrmPanel>
  );
}
