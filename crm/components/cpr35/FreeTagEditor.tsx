"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { api } from "@/crm/lib/api";
import type { SimpleTag } from "@/crm/types/cpr35";
import { cn } from "@/lib/utils";

/**
 * Free-text tags (spec §3.1.1): staff type any tag, multi-word tags included ("Housing
 * Disrepair"), so Enter or a comma adds a tag and spaces stay part of it.
 */
export default function FreeTagEditor({
  label,
  tags,
  canEdit,
  onAdd,
  onRemove,
  placeholder = "Type a tag, then Enter",
}: {
  label: string;
  tags: SimpleTag[];
  canEdit: boolean;
  onAdd: (payload: { tagId?: string; name?: string }) => Promise<SimpleTag[]>;
  onRemove: (tagId: string) => Promise<SimpleTag[]>;
  placeholder?: string;
}) {
  const listId = useId();
  const [current, setCurrent] = useState<SimpleTag[]>(tags);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SimpleTag[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const [sourceTags, setSourceTags] = useState(tags);
  if (sourceTags !== tags) {
    setSourceTags(tags);
    setCurrent(tags);
  }

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      api
        .listTags(query.trim() || undefined)
        .then((r) => setSuggestions(r.items))
        .catch(() => setSuggestions([]));
    }, 150);
    return () => clearTimeout(t);
  }, [open, query]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const have = new Set(current.map((t) => t.name.toLowerCase()));
  const options = suggestions.filter((s) => !have.has(s.name.toLowerCase())).slice(0, 8);

  async function add(payload: { tagId?: string; name?: string }) {
    const name = payload.name?.trim();
    if (!payload.tagId && !name) return;
    if (name && have.has(name.toLowerCase())) {
      setQuery("");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setCurrent(await onAdd(payload.tagId ? { tagId: payload.tagId } : { name }));
      setQuery("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the tag");
    } finally {
      setBusy(false);
    }
  }

  async function remove(tagId: string) {
    setBusy(true);
    setError(null);
    try {
      setCurrent(await onRemove(tagId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove the tag");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2" ref={boxRef}>
      <p className="text-sm font-medium text-ink">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {current.length === 0 && <span className="text-sm text-ink-muted">No tags</span>}
        {current.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-sidebar px-2.5 py-1 text-xs font-medium text-ink"
          >
            {tag.name}
            {canEdit && (
              <button
                type="button"
                aria-label={`Remove ${tag.name}`}
                disabled={busy}
                onClick={() => void remove(tag.id)}
                className="rounded-full p-0.5 hover:bg-black/5 disabled:opacity-50"
              >
                <X className="size-3" />
              </button>
            )}
          </span>
        ))}
      </div>
      {canEdit && (
        <div className="relative">
          <input
            type="text"
            value={query}
            disabled={busy}
            placeholder={placeholder}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              const v = e.target.value;
              if (v.endsWith(",")) {
                void add({ name: v.slice(0, -1) });
                return;
              }
              setQuery(v);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const exact = options.find((o) => o.name.toLowerCase() === query.trim().toLowerCase());
                void add(exact ? { tagId: exact.id } : { name: query });
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-label={label}
            className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-subtle focus:border-brand-light focus:ring-2 focus:ring-brand-muted"
          />
          {open && (options.length > 0 || query.trim()) && (
            <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-line bg-surface py-1 shadow-sm">
              {options.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => void add({ tagId: o.id })}
                    className="w-full px-3 py-1.5 text-left text-sm text-ink hover:bg-sidebar"
                  >
                    {o.name}
                  </button>
                </li>
              ))}
              {query.trim() && !options.some((o) => o.name.toLowerCase() === query.trim().toLowerCase()) && (
                <li>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => void add({ name: query })}
                    className={cn("flex w-full items-center gap-1.5 px-3 py-1.5 text-left text-sm text-ink hover:bg-sidebar")}
                  >
                    <Plus className="size-3.5 text-brand" /> Create &ldquo;{query.trim()}&rdquo;
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
