"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/crm/lib/api";
import LoadingSpinner from "@/crm/components/ui/LoadingSpinner";
import RecordingPlayer, {
  formatDateTime,
  formatDuration,
  formatUkNumber,
} from "@/crm/components/legacy-teamconnect/RecordingPlayer";
import type { LegacyTeamConnectCall } from "@/crm/types";

export default function TeamConnectCallsView() {
  const [calls, setCalls] = useState<LegacyTeamConnectCall[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listLegacyTeamConnectCalls()
      .then((r) => setCalls(r.calls))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load calls"));
  }, []);

  const recordings = calls?.filter((c) => c.hasRecording).length ?? 0;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-8">
      <h1 className="text-lg font-semibold text-(--color-tc-40)">Team Connect Calls</h1>
      <p className="mt-1 text-xs text-(--color-tc-30)">
        {calls
          ? `${calls.length} call${calls.length === 1 ? "" : "s"} · ${recordings} recording${recordings === 1 ? "" : "s"} saved`
          : "Archive of calls placed through Team Connect"}
      </p>

      {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
      {!calls && !error ? (
        <div className="flex h-32 items-center justify-center">
          <LoadingSpinner />
        </div>
      ) : null}
      {calls && calls.length === 0 ? (
        <p className="mt-6 text-sm text-(--color-tc-30)">No Team Connect calls archived yet.</p>
      ) : null}

      {calls && calls.length > 0 ? (
        <div className="mt-4 overflow-x-auto rounded-xl border border-(--color-tc-20) bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-(--color-tc-20) text-xs uppercase tracking-wide text-(--color-tc-30)">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Number</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Length</th>
                <th className="px-4 py-3 font-medium">Recording</th>
              </tr>
            </thead>
            <tbody>
              {calls.map((call) => (
                <tr key={call.id} className="border-b border-(--color-tc-20) last:border-b-0 align-middle">
                  <td className="whitespace-nowrap px-4 py-3 text-(--color-tc-40)">{formatDateTime(call.startedAt)}</td>
                  <td className="px-4 py-3">
                    {call.leadId ? (
                      <Link href={`/crm/leads/${call.leadId}`} className="font-medium text-(--color-primary) underline">
                        {call.customerName ?? "Open lead"}
                      </Link>
                    ) : (
                      <span className="text-(--color-tc-30)">{call.customerName ?? "Not matched"}</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-(--color-tc-40)">{formatUkNumber(call.peerNumber)}</td>
                  <td className="px-4 py-3 text-(--color-tc-40)">
                    {call.status ?? "—"}
                    {call.failedReason ? (
                      <span className="block text-xs text-(--color-tc-30)">{call.failedReason}</span>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-(--color-tc-40)">
                    {formatDuration(call.durationSeconds || call.recordingDuration)}
                  </td>
                  <td className="px-4 py-3">
                    {call.hasRecording ? (
                      <RecordingPlayer callId={call.id} />
                    ) : (
                      <span className="text-xs text-(--color-tc-30)">None</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
