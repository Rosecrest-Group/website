import type { LeadChat, Message } from "@/crm/types";

/** What the API stores when the chat did not give an address or postcode. */
export const TO_CONFIRM = "To confirm";

const ROKOCHAT_APP_URL = (process.env.NEXT_PUBLIC_ROKOCHAT_APP_URL ?? "https://app.rokochat.com").replace(
  /\/$/,
  "",
);

/** True for a value that stands in for something nobody has told us yet. */
export function isToConfirm(value: string | null | undefined): boolean {
  const v = (value ?? "").trim().toLowerCase();
  return v === "" || v === "to confirm";
}

/** Phone numbers the intake paths store when the enquiry came without one. */
export function isMissingPhone(phone: string | null | undefined): boolean {
  const v = (phone ?? "").trim();
  return v === "" || v.startsWith("+440000");
}

export function rokochatConversationUrl(conversationId: string | null | undefined): string | null {
  return conversationId ? `${ROKOCHAT_APP_URL}/conversations/${encodeURIComponent(conversationId)}` : null;
}

/** Message channel for live chat lines the API copies into the lead's message thread. */
export const LIVE_CHAT_CHANNEL = "LIVE_CHAT";

/** Chat lines are a record of what was said in Rokochat. They are never sent or replied to from the CRM. */
export function isLiveChatMessage(message: Pick<Message, "channel">): boolean {
  return message.channel === LIVE_CHAT_CHANNEL;
}

export type LiveChatSpeaker = "Visitor" | "AI agent" | "Team";

/** Who said a chat line. The API marks AI replies in `fromAddress`; other outbound lines are teammates. */
export function liveChatSpeaker(message: Pick<Message, "direction" | "fromAddress">): LiveChatSpeaker {
  if (message.direction !== "OUTBOUND") return "Visitor";
  return /^ai\b/i.test((message.fromAddress ?? "").trim()) ? "AI agent" : "Team";
}

export const EMAIL_NOT_CONFIRMED_LABEL = "Matched by browser, not confirmed";
export const EMAIL_NOT_CONFIRMED_HELP =
  "Nobody typed this email in this chat. It was carried over from an earlier chat in the same browser, so check it is the same person before relying on it.";

/** True when the chat's email was reused from an earlier chat in the same browser. */
export function isEmailCarriedOver(emailSource: unknown): boolean {
  return emailSource === "earlier_chat";
}

export function chatRoleLabel(role: string): string {
  if (role === "visitor") return "Visitor";
  if (role === "ai") return "AI agent";
  if (role === "agent") return "Team";
  return role;
}

/** Who was answering when the visitor left their details. */
export function chatAnsweredBy(chat: Pick<LeadChat, "capturedBy" | "teamOnline">): string | null {
  const who =
    chat.capturedBy === "ai_agent"
      ? "AI agent"
      : chat.capturedBy === "teammate"
        ? "A teammate"
        : chat.capturedBy === "offline_form"
          ? "Offline form"
          : chat.capturedBy === "widget_form"
            ? "Chat details form"
            : null;
  if (!who) return null;
  if (chat.teamOnline === false) return `${who}, team offline`;
  if (chat.teamOnline === true) return `${who}, team online`;
  return who;
}

export function chatSummaryCredit(chat: Pick<LeadChat, "capturedBy">): string {
  return chat.capturedBy === "ai_agent"
    ? "Summary written by the Rokochat AI agent"
    : "Summary from Rokochat";
}

export function chatAnswerLabel(key: string): string {
  const words = key.replace(/_/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : key;
}

export function chatTimeRange(chat: Pick<LeadChat, "messages" | "firstEventAt">): string | null {
  const first = chat.messages[0]?.at ?? chat.firstEventAt;
  const last = chat.messages.at(-1)?.at;
  const start = first ? new Date(first) : null;
  if (!start || Number.isNaN(start.getTime())) return null;
  const day = start.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const time = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const end = last ? new Date(last) : null;
  if (!end || Number.isNaN(end.getTime()) || end.getTime() === start.getTime()) return `${day} ${time(start)}`;
  return `${day} ${time(start)} to ${time(end)}`;
}
