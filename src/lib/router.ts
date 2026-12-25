import { addTransitionType, startTransition, useEffect, useState } from "react";

export const path = () => location.hash.replace(/^#/, "") || "/";
export const go = (to: string) => { location.hash = to; };

export const inLesson = (p: string) => /^\/(lesson|follow)\//.test(p);
/** Names the movement for index.css: a step in, a step out, or a change between two equal pages. */
export const movement = (from: string, to: string) => (inLesson(from) === inLesson(to) ? "page" : inLesson(to) ? "step-in" : "step-out");

/** The page on screen. The old page stays until the code of the new one is ready, so the reader never sees a blank page. */
export function usePath() {
  const [shown, setShown] = useState(path);
  useEffect(() => {
    let from = shown;
    const follow = () => {
      const to = path();
      if (to === from) return;
      const kind = movement(from, to);
      from = to;
      startTransition(() => {
        addTransitionType(kind);
        setShown(to);
      });
    };
    follow();
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
    // The listener keeps its own last page, so it is set up once.
  }, []);
  return shown;
}
