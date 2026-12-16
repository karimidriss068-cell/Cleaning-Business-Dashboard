"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { Bookmark, X } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Saved views: named filter sets a member keeps for a table (per browser, like density). The stored text is parsed with the
// caller's zod schema, so a stale or edited entry is dropped instead of breaking the table.

const MAX_VIEWS = 8;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => { listeners.delete(fn); window.removeEventListener("storage", fn); };
};
const read = (key: string): string => { try { return window.localStorage.getItem(key) ?? "[]"; } catch { return "[]"; } };

export function useSavedViews<T>(storageKey: string, valueSchema: z.ZodType<T>) {
  const raw = useSyncExternalStore(subscribe, () => read(storageKey), () => "[]");
  const views = useMemo(() => {
    const schema = z.array(z.object({ name: z.string().min(1).max(40), value: valueSchema })).max(MAX_VIEWS);
    try { const r = schema.safeParse(JSON.parse(raw)); return r.success ? r.data : []; } catch { return []; }
  }, [raw, valueSchema]);
  const write = useCallback((next: { name: string; value: T }[]) => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* storage blocked: the view just isn't kept */ }
    listeners.forEach((l) => l());
  }, [storageKey]);
  return {
    views,
    save: (name: string, value: T) => write([...views.filter((v) => v.name !== name), { name, value }].slice(-MAX_VIEWS)),
    remove: (name: string) => write(views.filter((v) => v.name !== name)),
  };
}

/** A row of the member's saved views, a way to save the current one, and a delete on each. */
export function SavedViews<T>({
  storageKey, valueSchema, current, onApply, isActive,
}: {
  storageKey: string;
  valueSchema: z.ZodType<T>;
  current: T;
  onApply: (value: T) => void;
  isActive: (value: T) => boolean;
}) {
  const { views, save, remove } = useSavedViews(storageKey, valueSchema);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const commit = () => {
    const n = name.trim();
    if (!n) return;
    save(n, current);
    setName("");
    setNaming(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-hairline px-5 py-2.5" aria-label="Saved views">
      <span className="inline-flex items-center gap-1 text-[12px] text-ink-muted"><Bookmark className="size-3.5" aria-hidden />Saved views</span>
      {views.map((v, i) => (
        <span key={v.name} style={{ "--i": i } as React.CSSProperties} className="kc-domino inline-flex h-7 items-center rounded-full border border-hairline text-[13px]">
          <button type="button" onClick={() => onApply(v.value)} aria-pressed={isActive(v.value)} className={`h-full rounded-l-full px-2.5 font-medium ${isActive(v.value) ? "bg-highlight text-brand-text" : "text-ink hover:bg-surface-raised"}`}>{v.name}</button>
          <button type="button" onClick={() => remove(v.name)} aria-label={`Remove saved view ${v.name}`} className="h-full rounded-r-full px-1.5 text-ink-muted hover:text-ink"><X className="size-3.5" aria-hidden /></button>
        </span>
      ))}
      {views.length === 0 && !naming && <span className="text-[12px] text-ink-muted">None yet</span>}
      {naming ? (
        <form onSubmit={(e) => { e.preventDefault(); commit(); }} className="flex items-center gap-1.5">
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Name this view" aria-label="Name this view" maxLength={40} className="h-7 w-40 text-[13px]" />
          <Button type="submit" size="sm" disabled={!name.trim()}>Save</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => { setNaming(false); setName(""); }}>Cancel</Button>
        </form>
      ) : (
        views.length < MAX_VIEWS && <Button type="button" size="sm" variant="ghost" onClick={() => setNaming(true)}>Save this view</Button>
      )}
    </div>
  );
}
