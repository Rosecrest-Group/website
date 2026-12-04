import { AlertTriangle } from "lucide-react";
import { EMAIL_NOT_CONFIRMED_HELP, EMAIL_NOT_CONFIRMED_LABEL } from "@/crm/lib/liveChat";
import { cn } from "@/lib/utils";

/**
 * Shown on a live chat whose email was carried over from an earlier chat in the same browser.
 * The same browser is not proof of the same person, so the CRM says so wherever the chat appears.
 */
export default function ChatEmailNotConfirmed({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold leading-none text-amber-800">
        <AlertTriangle className="size-3 shrink-0" aria-hidden />
        {EMAIL_NOT_CONFIRMED_LABEL}
      </span>
      <p className="text-xs text-ink-muted">{EMAIL_NOT_CONFIRMED_HELP}</p>
    </div>
  );
}
