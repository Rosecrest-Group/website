"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Phone, Search } from "lucide-react";
import { api } from "@/crm/lib/api";
import LoadingSpinner from "@/crm/components/ui/LoadingSpinner";
import { formatInboxListTime } from "@/crm/lib/formatChatTime";
import { scrollChatContainerToBottom } from "@/crm/lib/scrollChatThread";
import { useInfiniteScroll } from "@/crm/lib/useInfiniteScroll";
import RecordingPlayer, {
  formatDateTime,
  formatDuration,
  formatUkNumber,
} from "@/crm/components/legacy-teamconnect/RecordingPlayer";
import type {
  LegacyTeamConnectSummary,
  LegacyTeamConnectThread,
  LegacyTeamConnectThreadDetail,
} from "@/crm/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

type TimelineItem =
  | { kind: "sms"; at: string; message: LegacyTeamConnectThreadDetail["messages"][number] }
  | { kind: "call"; at: string; call: LegacyTeamConnectThreadDetail["calls"][number] };

function threadName(thread: LegacyTeamConnectThread) {
  return thread.customerName ?? formatUkNumber(thread.peerNumber);
}

export default function TeamConnectSmsView() {
  const listRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const loadingMoreRef = useRef(false);
  const activeQueryRef = useRef("");

  const [summary, setSummary] = useState<LegacyTeamConnectSummary | null>(null);
  const [threads, setThreads] = useState<LegacyTeamConnectThread[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [selectedPeer, setSelectedPeer] = useState<string | null>(null);
  const [detail, setDetail] = useState<LegacyTeamConnectThreadDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  useEffect(() => {
    api.getLegacyTeamConnectSummary().then(setSummary).catch(() => setSummary(null));
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const next = searchQuery.trim();
      if (next === activeQueryRef.current) return;
      activeQueryRef.current = next;
      setLoading(true);
      setListError(null);
      setActiveQuery(next);
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchQuery]);

  const fetchThreads = useCallback(
    (opts: { page: number; query: string }) =>
      api.listLegacyTeamConnectThreads({ page: opts.page, limit: PAGE_SIZE, query: opts.query || undefined }),
    []
  );

  const applyThreads = useCallback(
    (result: Awaited<ReturnType<typeof api.listLegacyTeamConnectThreads>>, append: boolean) => {
      setThreads((prev) => {
        if (!append) return result.threads;
        const seen = new Set(prev.map((t) => t.peerNumber));
        return [...prev, ...result.threads.filter((t) => !seen.has(t.peerNumber))];
      });
      setPage(result.page);
      setHasMore(result.hasMore);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    fetchThreads({ page: 1, query: activeQuery })
      .then((result) => {
        if (!cancelled) applyThreads(result, false);
      })
      .catch((e) => {
        if (cancelled) return;
        setThreads([]);
        setHasMore(false);
        setListError(e instanceof Error ? e.message : "Failed to load conversations");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeQuery, applyThreads, fetchThreads]);

  const loadMore = useCallback(() => {
    if (!hasMore || loading || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    fetchThreads({ page: page + 1, query: activeQuery })
      .then((result) => applyThreads(result, true))
      .catch(() => undefined)
      .finally(() => {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      });
  }, [activeQuery, applyThreads, fetchThreads, hasMore, loading, page]);

  useInfiniteScroll({ rootRef: listRef, sentinelRef, enabled: hasMore && !loading, onLoadMore: loadMore });

  const openThread = useCallback(async (peerNumber: string) => {
    setSelectedPeer(peerNumber);
    setMobileShowThread(true);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      setDetail(await api.getLegacyTeamConnectThread(peerNumber));
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Failed to load conversation");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useLayoutEffect(() => {
    if (detail) scrollChatContainerToBottom(messagesRef.current, "instant");
  }, [detail]);

  const timeline: TimelineItem[] = detail
    ? [
        ...detail.messages.map((message) => ({
          kind: "sms" as const,
          at: message.sentAt ?? message.remoteCreatedAt ?? "",
          message,
        })),
        ...detail.calls.map((call) => ({ kind: "call" as const, at: call.startedAt ?? "", call })),
      ].sort((a, b) => a.at.localeCompare(b.at))
    : [];

  const selectedThread = threads.find((t) => t.peerNumber === selectedPeer);

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <div
        ref={listRef}
        className={cn(
          "min-h-0 w-80 max-w-full shrink-0 overflow-y-auto border-r border-(--color-tc-20) bg-white max-md:w-full",
          mobileShowThread && "max-md:hidden"
        )}
      >
        <div className="border-b border-(--color-tc-20) p-4">
          <h1 className="mb-1 text-lg font-semibold text-(--color-tc-40)">Team Connect SMS</h1>
          <p className="mb-3 text-[10px] leading-relaxed text-(--color-tc-30)">
            {summary
              ? `${summary.threadTotal.toLocaleString()} conversations · ${summary.smsTotal.toLocaleString()} messages · archived ${formatDateTime(summary.lastExtractedAt)}`
              : "Archive of SMS sent and received through Team Connect"}
          </p>
          <div className="relative min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-(--color-tc-30)"
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, number or text…"
              className="h-9 w-full min-w-0 rounded-lg border border-(--color-tc-20) bg-(--color-nc-10) py-2 pl-9 pr-3 text-sm text-(--color-tc-40) outline-none placeholder:text-(--color-tc-30) focus:ring-2 focus:ring-(--color-primary)/20"
            />
          </div>
          {listError ? <p className="mt-3 text-xs text-red-700">{listError}</p> : null}
        </div>

        {loading && threads.length === 0 ? (
          <div className="flex h-32 items-center justify-center">
            <LoadingSpinner />
          </div>
        ) : null}

        {!loading && threads.length === 0 && !listError ? (
          <div className="px-4 py-6 text-sm text-(--color-tc-30)">
            {activeQuery ? "No conversations match your search." : "No Team Connect messages archived yet."}
          </div>
        ) : null}

        {threads.map((thread) => (
          <button
            key={thread.peerNumber}
            type="button"
            onClick={() => void openThread(thread.peerNumber)}
            className={cn(
              "w-full border-b border-(--color-tc-20) border-l-2 border-l-transparent px-4 py-3 text-left transition hover:bg-(--color-nc-10)",
              selectedPeer === thread.peerNumber && "border-l-brand bg-brand-muted/70 hover:bg-brand-muted/70"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-(--color-tc-40)">{threadName(thread)}</p>
                {thread.customerName ? (
                  <p className="mt-0.5 truncate text-xs text-(--color-tc-30)">{formatUkNumber(thread.peerNumber)}</p>
                ) : null}
              </div>
              <span className="shrink-0 text-[10px] text-(--color-tc-30)">
                {thread.lastAt ? formatInboxListTime(thread.lastAt) : ""}
              </span>
            </div>
            <p className="mt-1 truncate text-xs text-(--color-tc-30)">
              {thread.lastDirection === "sent" ? "You: " : ""}
              {thread.lastBody || "No preview"}
            </p>
            <p className="mt-1 text-[10px] text-(--color-tc-30)">
              {thread.messageCount} message{thread.messageCount === 1 ? "" : "s"}
            </p>
          </button>
        ))}

        {hasMore ? <div ref={sentinelRef} className="h-8" aria-hidden /> : null}
        {loadingMore ? (
          <div className="flex h-12 items-center justify-center">
            <LoadingSpinner />
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "min-h-0 min-w-0 flex-1 flex-col bg-(--color-nc-10)",
          mobileShowThread ? "flex" : "max-md:hidden md:flex"
        )}
      >
        {selectedPeer ? (
          <div className="flex min-h-0 flex-1 flex-col p-4 md:p-6">
            <div className="mb-3 md:hidden">
              <button
                type="button"
                onClick={() => setMobileShowThread(false)}
                className="text-sm font-medium text-(--color-primary)"
              >
                ← Back
              </button>
            </div>

            <header className="mb-4 shrink-0 rounded-xl border border-(--color-tc-20) bg-white px-4 py-3">
              <h2 className="text-base font-semibold text-(--color-tc-40)">
                {detail?.customer?.name ?? (selectedThread ? threadName(selectedThread) : formatUkNumber(selectedPeer))}
              </h2>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-(--color-tc-30)">
                <span>{formatUkNumber(selectedPeer)}</span>
                {detail?.customer?.email ? <span>{detail.customer.email}</span> : null}
                {detail?.leadId ? (
                  <Link href={`/crm/leads/${detail.leadId}`} className="font-medium text-(--color-primary) underline">
                    Open lead
                  </Link>
                ) : (
                  <span>Not matched to a CRM customer</span>
                )}
              </div>
            </header>

            {detailLoading ? (
              <div className="flex min-h-0 flex-1 items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : detailError ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {detailError}
              </div>
            ) : (
              <div ref={messagesRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto">
                {timeline.map((item) =>
                  item.kind === "sms" ? (
                    <div
                      key={`sms-${item.message.id}`}
                      className={cn("flex", item.message.direction === "sent" ? "justify-end" : "justify-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                          item.message.direction === "sent"
                            ? "rounded-br-sm bg-(--color-primary) text-white"
                            : "rounded-bl-sm border border-(--color-tc-20) bg-white text-(--color-tc-40)"
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{item.message.body}</p>
                        <p
                          className={cn(
                            "mt-1 text-[10px]",
                            item.message.direction === "sent" ? "text-white/75" : "text-(--color-tc-30)"
                          )}
                        >
                          {formatDateTime(item.at)}
                          {item.message.status && item.message.direction === "sent" ? ` · ${item.message.status}` : ""}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div key={`call-${item.call.id}`} className="flex justify-center">
                      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-(--color-tc-20) bg-white px-4 py-2 text-xs text-(--color-tc-30)">
                        <Phone className="size-3.5" aria-hidden />
                        <span>
                          Call · {item.call.status ?? "unknown"} · {formatDuration(item.call.durationSeconds)} ·{" "}
                          {formatDateTime(item.at)}
                        </span>
                        {item.call.hasRecording ? <RecordingPlayer callId={item.call.id} /> : null}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center px-6 text-center text-sm text-(--color-tc-30)">
            Select a conversation to view the full thread
          </div>
        )}
      </div>
    </div>
  );
}
