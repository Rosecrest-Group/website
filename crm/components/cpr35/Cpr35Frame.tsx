"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One section of a CPR35 job. In the Survey workflow card it looks like the Level 1-3 sections;
 * `bare` drops the box and heading for use inside a Matter file row, which has its own.
 */
export function Cpr35Frame({
  title,
  hint,
  icon: Icon,
  bare = false,
  children,
}: {
  title: string;
  hint?: ReactNode;
  icon: LucideIcon;
  bare?: boolean;
  children: ReactNode;
}) {
  if (bare) return <>{children}</>;
  return (
    <section className="space-y-4 rounded-xl border border-line bg-sidebar/40 p-4 sm:p-5">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-muted text-brand">
          <Icon className="size-4" aria-hidden />
        </div>
        <div>
          <h3 className="text-sm font-medium text-ink">{title}</h3>
          {hint && <p className="text-xs text-ink-muted">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** A collapsed row of the Matter file. The content stays mounted so unsaved typing survives closing it. */
export function Cpr35FileRow({
  title,
  summary,
  attention = false,
  children,
}: {
  title: string;
  summary?: string;
  attention?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const contentId = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-lg py-4 text-left hover:text-brand"
      >
        <span className="shrink-0 text-sm font-medium text-ink">{title}</span>
        {summary && (
          <span className={cn("ml-auto min-w-0 truncate text-xs", attention ? "text-amber-700" : "text-ink-muted")}>
            {summary}
          </span>
        )}
        <ChevronDown
          className={cn("size-4 shrink-0 text-ink-muted transition-transform", !summary && "ml-auto", open && "rotate-180")}
          aria-hidden
        />
      </button>
      <div id={contentId} hidden={!open} className="pb-5">
        {children}
      </div>
    </div>
  );
}
