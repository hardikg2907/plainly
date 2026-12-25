import { type ComponentType, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";
import { whenIdle } from "@/lib/idle";
import type { PanelProps } from "./popover-panel";

let Panel: ComponentType<PanelProps> | undefined;
export const loadPopover = () => import("./popover-panel").then((m) => { Panel = m.default; });
const preload = () => void loadPopover().catch(() => {});

type Content = Omit<PanelProps, "open" | "onOpenChange" | "button" | "id">;

/**
 * A button that opens a panel, whose code arrives later. Spread `trigger` on the button, which stays the same element.
 * `panel` draws what the button opens. `onOpen` runs before it opens.
 */
export function useLazyPopover(onOpen?: (button: HTMLButtonElement) => void) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Stays true, so that the panel can play its way out.
  const [used, setUsed] = useState(false);
  const [, setArrived] = useState(false);
  const fail = useLoadFailure();
  const id = useId();
  useEffect(() => whenIdle(loadPopover), []);

  const change = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setUsed(true);
    if (!Panel) loadPopover().then(() => setArrived(true), (error: Error) => { setOpen(false); fail(error); });
  };
  const shown = open && Panel !== undefined;
  const trigger = {
    ref: button, type: "button", "data-slot": "popover-trigger", "data-state": shown ? "open" : "closed",
    "aria-haspopup": "dialog", "aria-expanded": shown, "aria-controls": shown ? id : undefined,
    onPointerEnter: preload, onFocus: preload, onTouchStart: preload,
    onClick: () => { if (!open) onOpen?.(button.current!); change(!open); },
  } as const;
  const panel = (content: Content): ReactNode => (used && Panel ? <Panel {...content} id={id} open={open} onOpenChange={change} button={button} /> : null);
  return { trigger, panel, setOpen: change };
}
