import { useState } from "react";

const MAX = 20_000;

/** Text that survives a reload. It has its own key, because it is work in progress and not progress. */
export function useDraft(id: string, first: string) {
  const key = `plainly.draft.${id}`;
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(key)?.slice(0, MAX) ?? first;
    } catch {
      return first;
    }
  });
  const save = (next: string) => {
    setText(next);
    try {
      if (next === first) localStorage.removeItem(key);
      else localStorage.setItem(key, next.slice(0, MAX));
    } catch {
      // The text still works on this page when the browser does not allow saving.
    }
  };
  return [text, save] as const;
}
