import { useEffect, useEffectEvent, useState } from "react";

const MAX = 20_000;

/** With `bound`, the text belongs to this `first`. When `first` changes, the old text no longer fits, and it is not read. */
function read(key: string, first: string, bound: boolean) {
  try {
    const saved = localStorage.getItem(key);
    if (!saved || !bound) return saved?.slice(0, MAX) ?? first;
    const [from, text] = JSON.parse(saved) as unknown[];
    return from === first && typeof text === "string" ? text.slice(0, MAX) : first;
  } catch {
    return first;
  }
}

/** Text that survives a reload. It has its own key, because it is work in progress and not progress. */
export function useDraft(id: string, first: string, bound = false) {
  const key = `plainly.draft.${id}`;
  const [text, setText] = useState(() => read(key, first, bound));
  const save = (next: string) => {
    setText(next);
    try {
      const kept = next.slice(0, MAX);
      if (next === first) localStorage.removeItem(key);
      else localStorage.setItem(key, bound ? JSON.stringify([first, kept]) : kept);
    } catch {
      // The text still works on this page when the browser does not allow saving.
    }
  };
  // Without this, a second tab would write its old text over the newer one.
  const onStorage = useEffectEvent((e: StorageEvent) => { if (e.key === key) setText(read(key, first, bound)); });
  useEffect(() => {
    const listener = (e: StorageEvent) => onStorage(e);
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, []);
  return [text, save] as const;
}
