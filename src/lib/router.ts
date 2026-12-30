import { addTransitionType, startTransition, useEffect, useState } from "react";

const tidy = (p: string) => p.replace(/\/+$/, "").replace(/^\/+/, "/") || "/";
/** The page with the starting questions is gone. Old links and bookmarks lead to the course. */
const now = (p: string) => (tidy(p) === "/start" ? "/" : tidy(p));
export const path = () => tidy(location.pathname);

/** Links from before the site had real addresses look like /#/lesson/rag. The address changes in place, so Back still works. */
export function openOld() {
  const old = /^#(\/[\w/-]*)$/.exec(location.hash)?.[1] ?? location.pathname, to = now(old);
  if (location.hash.startsWith("#/") || to !== tidy(old)) history.replaceState(history.state, "", to);
}

const listeners = new Set<() => void>();
/** Calls back after every change of page, also after Back and Forward. */
export const onMove = (f: () => void) => { listeners.add(f); return () => void listeners.delete(f); };
const moved = () => { for (const f of listeners) f(); };

/** Each entry of the history has a key, and the place where the reader left it. `y` in the entry itself outlives a reload. */
interface Entry { key: string; y?: number }
const entry = () => history.state as Entry | null;
const left = new Map<string, number>();
let here = "";
/** Set after Back and Forward only. */
let arriveAt: number | null = null;
export const cameBack = () => arriveAt !== null;
/** Where the page on its way in starts: at the top, or after Back at the old place. */
export const startAt = () => arriveAt ?? 0;

/** With `over`, the page takes the place of this one, so Back skips it. */
export function go(to: string, over = false) {
  if (now(to) === path()) return;
  // From here on the app sets the scroll itself. The browser would move the old page before the new one is there.
  history.scrollRestoration = "manual";
  const from = entry()?.key ?? here;
  if (!over) {
    left.set(from, scrollY);
    history.replaceState({ key: from, y: scrollY } satisfies Entry, "");
  }
  here = crypto.randomUUID?.() ?? `${Date.now()}`;
  history[over ? "replaceState" : "pushState"]({ key: here } satisfies Entry, "", now(to));
  arriveAt = null;
  moved();
}

function back() {
  left.set(here, scrollY);
  openOld();
  here = entry()?.key ?? "";
  arriveAt = left.get(here) ?? entry()?.y ?? 0;
  moved();
}

let started = false;
function start() {
  if (started) return;
  started = true;
  here = entry()?.key ?? "";
  addEventListener("popstate", back);
  // A reload is the browser's work, and only it knows the place in a page that never moved.
  addEventListener("pagehide", () => { history.scrollRestoration = "auto"; });
  addEventListener("pageshow", (e: PageTransitionEvent) => { if (e.persisted) history.scrollRestoration = "manual"; });
}

/** The screens without the side menu. */
export const inLesson = (p: string) => /^\/(lesson|follow|interview)\//.test(p);
/** Names the movement for index.css: a step in, a step out, or a change between two equal pages. */
export const movement = (from: string, to: string) => (inLesson(from) === inLesson(to) ? "page" : inLesson(to) ? "step-in" : "step-out");

/**
 * The page on screen, and the page that the reader asked for. The old page stays until the code of the new one is ready, so the reader never sees a blank page.
 * The build passes the `first` page, because it has no address.
 */
export function usePath(first?: string) {
  const [shown, setShown] = useState(() => first ?? path());
  const [wanted, setWanted] = useState(shown);
  useEffect(() => {
    let from = shown;
    const follow = () => {
      const to = path();
      if (to === from) return;
      const kind = movement(from, to);
      from = to;
      setWanted(to);
      startTransition(() => {
        addTransitionType(kind);
        setShown(to);
      });
    };
    start();
    follow();
    return onMove(follow);
    // The listener keeps its own last page, so it is set up once.
  }, []);
  return { shown, wanted };
}
