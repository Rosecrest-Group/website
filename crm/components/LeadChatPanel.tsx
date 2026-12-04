"use client";

import type { LeadChat } from "@/crm/types";
import CrmPanel from "@/crm/components/ui/CrmPanel";
import ChatEmailNotConfirmed from "@/crm/components/ChatEmailNotConfirmed";
import {
  chatAnswerLabel,
  chatAnsweredBy,
  chatSummaryCredit,
  isEmailCarriedOver,
  rokochatConversationUrl,
} from "@/crm/lib/liveChat";

/** What the visitor asked for in a Rokochat live chat: the summary and the answers they gave. */
export default function LeadChatPanel({ chat, fallbackMessage }: { chat: LeadChat; fallbackMessage?: string | null }) {
  const answers = Object.entries(chat.answers ?? {}).filter(([, value]) => value);
  const answeredBy = chatAnsweredBy(chat);
  const conversationUrl = rokochatConversationUrl(chat.conversationId);
  const summary = chat.summary?.trim() || (answers.length === 0 ? fallbackMessage?.trim() : "") || "";

  return (
    <CrmPanel title="Chat enquiry">
      <div className="space-y-3 text-sm">
        {isEmailCarriedOver(chat.emailSource) ? <ChatEmailNotConfirmed /> : null}
        {summary ? (
          <div>
            <p className="whitespace-pre-wrap text-ink">{summary}</p>
            {chat.summary?.trim() ? (
              <p className="mt-1 text-xs text-ink-muted">{chatSummaryCredit(chat)}</p>
            ) : null}
          </div>
        ) : (
          <p className="text-ink-muted">No summary yet. The transcript is under Activity.</p>
        )}

        {answers.length > 0 || answeredBy ? (
          <dl className="grid gap-x-4 gap-y-2 border-t border-line pt-3 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
            {answers.map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-ink-muted">{chatAnswerLabel(key)}</dt>
                <dd className="min-w-0 break-words font-medium text-ink">{value}</dd>
              </div>
            ))}
            {answeredBy ? (
              <div className="contents">
                <dt className="text-ink-muted">Answered by</dt>
                <dd className="min-w-0 font-medium text-ink">{answeredBy}</dd>
              </div>
            ) : null}
            <div className="contents">
              <dt className="text-ink-muted">Marketing</dt>
              <dd className="min-w-0 font-medium text-ink">
                {chat.marketingConsent ? "Agreed in the chat" : "No consent. Enquiry contact only."}
              </dd>
            </div>
          </dl>
        ) : null}

        {conversationUrl ? (
          <a
            href={conversationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex font-medium text-brand hover:underline"
          >
            Open in Rokochat
          </a>
        ) : null}
      </div>
    </CrmPanel>
  );
}
