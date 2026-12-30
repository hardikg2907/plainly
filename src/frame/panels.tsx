import { type ComponentType, useEffect, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";

/** What a settings part does at once when it opens. */
export type Ask = "start-over" | "saved" | "sign-out";
export interface PanelProps { path: string; ask?: Ask; open: boolean; onOpenChange: (open: boolean) => void; onClosed: (e: Event) => void }

type Name = "settings" | "keys";
type View = ComponentType<PanelProps>;
const LOADS: Record<Name, () => Promise<{ default: View }>> = { settings: () => import("./settings"), keys: () => import("./keys") };

/** For hover and focus, so that a press does not wait. */
export const preloadPanel = (name: Name) => void LOADS[name]().catch(() => {});
let show = (_name: Name, _ask?: Ask) => {};
export const openPanel = (name: Name, ask?: Ask) => show(name, ask);

const TYPING = "input:not([type=radio],[type=checkbox]), textarea, select, [contenteditable]";
const DIALOG = "[data-slot=dialog-content]:not([data-state=closed])";

/** The settings and the list of keys. They open from every page, so they stand in the app once, and their code loads on demand. */
export function Panels({ path }: { path: string }) {
  const [panel, setPanel] = useState<{ View: View; ask?: Ask; n: number } | null>(null);
  const [openOn, setOpenOn] = useState<string | null>(null);
  const cameFrom = useRef<HTMLElement | null>(null);
  const fail = useLoadFailure();

  useEffect(() => {
    show = (name, ask) => {
      const at = document.activeElement as HTMLElement | null;
      if (!at?.closest(DIALOG)) cameFrom.current = at;
      LOADS[name]().then((m) => m.default).then((View) => { setPanel((old) => ({ View, ask, n: (old?.n ?? 0) + 1 })); setOpenOn(path); }, fail);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "?" || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if ((e.target instanceof Element && e.target.closest(TYPING)) || document.querySelector(DIALOG)) return;
      e.preventDefault();
      show("keys");
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [path]);

  const closed = (e: Event) => {
    e.preventDefault();
    // A new page takes the focus itself.
    if (openOn !== null && openOn !== path) return;
    const target = cameFrom.current?.isConnected && cameFrom.current !== document.body ? cameFrom.current : document.querySelector<HTMLElement>("h1");
    target?.focus({ preventScroll: true });
  };
  if (!panel) return null;
  const { View, ask, n } = panel;
  return <View key={n} path={path} ask={ask} open={openOn === path} onOpenChange={(open) => setOpenOn(open ? path : null)} onClosed={closed} />;
}
