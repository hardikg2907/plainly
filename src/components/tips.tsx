import { useEffect, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface Tip { text: string; keys?: string; side: "top" | "right" | "bottom" | "left"; box: DOMRect }
const DELAY = 350;

const tipOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>("[data-tip]") : null);

/**
 * One tooltip for every element with `data-tip`, on hover and on focus.
 * The page works without it, so it loads late and no button has to wait for it.
 */
export default function Tips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const hold = useRef<() => void>(() => {});
  useEffect(() => {
    let timer = 0, at: HTMLElement | null = null;
    const hide = () => { clearTimeout(timer); at = null; setTip(null); };
    const show = (el: HTMLElement, wait: number) => {
      clearTimeout(timer);
      at = el;
      timer = window.setTimeout(() => {
        if (el.isConnected) setTip({ text: el.dataset.tip!, keys: el.dataset.keys, side: (el.dataset.tipSide as Tip["side"]) ?? "bottom", box: el.getBoundingClientRect() });
      }, wait);
    };
    // A short time, so the pointer can move onto the tooltip.
    const later = () => { clearTimeout(timer); timer = window.setTimeout(hide, 120); };
    hold.current = () => clearTimeout(timer);

    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = tipOf(e.target);
      if (el && el !== at) show(el, DELAY);
      else if (el) clearTimeout(timer);
      else if (at && !(e.target as Element).closest?.("[data-slot=tooltip-content]")) later();
    };
    const focus = (e: FocusEvent) => { const el = tipOf(e.target); if (el?.matches(":focus-visible")) show(el, 0); };
    // A finger has no hover, so a tap opens the explanation of a number. The next tap closes it.
    const tap = (e: MouseEvent) => { const el = tipOf(e.target); if (el && "explain" in el.dataset) show(el, 0); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };
    const on = [["pointerover", over], ["pointerdown", hide], ["click", tap], ["focusin", focus], ["focusout", hide], ["keydown", key]] as const;
    for (const [name, f] of on) document.addEventListener(name, f as EventListener, true);
    addEventListener("scroll", hide, { capture: true, passive: true });
    addEventListener("hashchange", hide);
    return () => {
      clearTimeout(timer);
      for (const [name, f] of on) document.removeEventListener(name, f as EventListener, true);
      removeEventListener("scroll", hide, { capture: true });
      removeEventListener("hashchange", hide);
    };
  }, []);

  if (!tip) return null;
  const { left, top, width, height } = tip.box;
  return (
    <TooltipProvider>
      <Tooltip open key={`${tip.text}${left}${top}`}>
        <TooltipTrigger asChild><span aria-hidden="true" className="pointer-events-none fixed" style={{ left, top, width, height }} /></TooltipTrigger>
        {/* The element already has this text as its name or inside it, so a screen reader does not need it twice. */}
        <TooltipContent side={tip.side} aria-hidden="true" onPointerEnter={() => hold.current()}>
          {tip.text}
          {tip.keys ? <kbd className="rounded border border-current/50 px-1.5 font-sans">{tip.keys}</kbd> : null}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
