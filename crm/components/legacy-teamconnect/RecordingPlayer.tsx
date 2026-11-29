"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { api } from "@/crm/lib/api";

/** Loads a short-lived signed URL for a saved Team Connect recording on first play. */
export default function RecordingPlayer({ callId }: { callId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (url) {
    return <audio controls autoPlay src={url} className="h-9 w-full max-w-xs" />;
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          try {
            const result = await api.getLegacyTeamConnectRecordingUrl(callId);
            setUrl(result.url);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Could not load recording");
          } finally {
            setLoading(false);
          }
        }}
        className="inline-flex items-center gap-1.5 rounded-full border border-(--color-tc-20) bg-white px-3 py-1 text-xs font-medium text-(--color-tc-40) transition hover:bg-(--color-nc-10) disabled:opacity-60"
      >
        <Play className="size-3" aria-hidden />
        {loading ? "Loading…" : "Play recording"}
      </button>
      {error ? <span className="text-xs text-red-700">{error}</span> : null}
    </span>
  );
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** +447700900123 → 07700 900123 for display. */
export function formatUkNumber(number: string | null | undefined): string {
  if (!number) return "—";
  if (/^\+44\d{10}$/.test(number)) {
    const national = `0${number.slice(3)}`;
    return `${national.slice(0, 5)} ${national.slice(5)}`;
  }
  return number;
}
