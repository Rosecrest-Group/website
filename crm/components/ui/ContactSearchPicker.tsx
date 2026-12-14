"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/crm/lib/api";
import type { Customer } from "@/crm/types";
import { cn } from "@/lib/utils";

export interface ContactSearchPickerProps {
  label?: string;
  value: Customer | null;
  onChange: (contact: Customer | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function formatContactLabel(contact: Pick<Customer, "firstName" | "lastName" | "email">) {
  return `${contact.firstName} ${contact.lastName}`.trim() + ` · ${contact.email}`;
}

/** Search the Contacts directory (name, email or phone) and pick one existing contact. */
export default function ContactSearchPicker({
  label = "Find contact",
  value,
  onChange,
  placeholder = "Search by name, email or phone…",
  disabled = false,
}: ContactSearchPickerProps) {
  const listboxId = useId();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);

  const loadResults = useCallback(async (search: string) => {
    setLoading(true);
    setFailed(false);
    try {
      const params: Record<string, string> = { limit: "10" };
      if (search.trim()) params.search = search.trim();
      const res = await api.listCustomers(params);
      setResults(res.items);
      setHighlight(0);
    } catch {
      setResults([]);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => void loadResults(query), query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [open, query, loadResults]);

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  function select(contact: Customer) {
    onChange(contact);
    setQuery("");
    setOpen(false);
  }

  function clear() {
    onChange(null);
    setQuery("");
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const contact = results[highlight];
      if (contact) select(contact);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <div ref={containerRef} className="relative">
        {value ? (
          <div className="flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3">
            <span className="min-w-0 flex-1 truncate text-sm text-ink">{formatContactLabel(value)}</span>
            {!disabled && (
              <button
                type="button"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-sidebar hover:text-ink"
                onClick={clear}
                aria-label="Choose a different contact"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={query}
            disabled={disabled}
            placeholder={placeholder}
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-brand-light focus:ring-2 focus:ring-brand-muted disabled:opacity-50"
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
          />
        )}

        {open && !value && (
          <ul
            id={listboxId}
            role="listbox"
            className="absolute top-full z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-line bg-surface py-1 shadow-lg"
          >
            {loading && results.length === 0 ? (
              <li className="px-3 py-2 text-sm text-ink-muted">Searching…</li>
            ) : failed ? (
              <li className="px-3 py-2 text-sm text-red-600">Could not search contacts</li>
            ) : results.length === 0 ? (
              <li className="px-3 py-2 text-sm text-ink-muted">No contacts found</li>
            ) : (
              results.map((contact, i) => (
                <li key={contact.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={i === highlight}
                    className={cn("flex w-full flex-col gap-0.5 px-3 py-2 text-left hover:bg-sidebar", i === highlight && "bg-sidebar")}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => select(contact)}
                  >
                    <span className="text-sm font-medium text-ink">
                      {contact.firstName} {contact.lastName}
                    </span>
                    <span className="truncate text-xs text-ink-muted">
                      {[contact.email, contact.phone, contact.company].filter(Boolean).join(" · ")}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
