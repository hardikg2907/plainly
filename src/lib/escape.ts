import { useEffect, useEffectEvent } from "react";

const OPEN = "[role=dialog]:not([data-state=closed]), [role=listbox][data-state=open]";

/** Escape leaves the screen. An open dialog, popover or list takes the key first, and the code editor keeps it for itself. */
export function useEscape(leave: () => void) {
  const run = useEffectEvent(leave);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing || e.repeat || document.querySelector(OPEN)) return;
      if (e.target instanceof Element && e.target.closest("[data-keeps-escape]")) return;
      run();
    };
    // Before the dialogs hear it, because they would already be closing afterwards.
    addEventListener("keydown", onKey, true);
    return () => removeEventListener("keydown", onKey, true);
  }, []);
}
