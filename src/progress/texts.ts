/* The drill notes and the code of the reader. The site saves each one under its own key, see drills/draft.ts. */

const KEY = "plainly.draft.";
/** Each text as the browser has it, by the id of its box. */
export type Texts = Map<string, string>;

/** The last part of a build saves its code together with the code that it began from. */
export const isBound = (id: string) => /^[^.]+\.[^.]+\.done$/.test(id);

export function savedTexts(): Texts {
  const all: Texts = new Map();
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(KEY)) all.set(key.slice(KEY.length), localStorage.getItem(key)!);
  } catch {
    // Without storage there are none.
  }
  return all;
}
/** What a person would call a note or code. A place in a list of jobs looks like "2:01", and nobody wrote that. */
export const countTexts = (texts: Texts) => [...texts.values()].filter((t) => t.trim() && !/^\d:\d*$/.test(t)).length;

/** Leaves only these texts in the browser. `core` saves the progress in between, when there is the most room. False when a text did not fit. */
export function putTexts(next: Texts, core: () => void) {
  const now = savedTexts(), ids = [...new Set([...now.keys(), ...next.keys()])].filter((id) => now.get(id) !== next.get(id));
  let all = true;
  try {
    for (const id of ids) if (!next.has(id)) localStorage.removeItem(KEY + id);
  } catch {
    // Nothing was saved in this case.
  }
  core();
  for (const id of ids) if (next.has(id)) try {
    localStorage.setItem(KEY + id, next.get(id)!);
  } catch {
    all = false;
  }
  // An open box hears of it as from another tab. It waits until the page is drawn, because the code that it begins from can be new too.
  setTimeout(() => { for (const id of ids) dispatchEvent(new StorageEvent("storage", { key: KEY + id })); });
  return all;
}
