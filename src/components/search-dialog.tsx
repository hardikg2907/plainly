import { SearchIcon } from "lucide-react";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";
import { IconButton } from "@/components/icon-button";
import { go, path } from "@/lib/router";
import { arrive } from "@/search/arrive";
import { cn } from "@/lib/utils";
import type { SearchBoxProps } from "@/search/search-box";

let Box: ComponentType<SearchBoxProps> | null = null;
export const loadSearch = () => import("@/search/search-box").then((m) => { Box = m.default; });
const preload = () => void loadSearch().catch(() => {});
const KEYS = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

let openBox = () => {};

/** Any page can have this button. The box itself is in the page once. */
export const SearchButton = ({ className }: { className?: string }) => (
  <IconButton label="Search" keys={KEYS} className={cn("text-primary-ink", className)} aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K" onClick={() => openBox()} onMouseEnter={preload} onFocus={preload} onTouchStart={preload}><SearchIcon /></IconButton>
);

/** The search box. ⌘K opens it from everywhere, also in a lesson. */
export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const cameFrom = useRef<HTMLElement | null>(null);
  const goingTo = useRef<string | null>(null);
  const fail = useLoadFailure();

  const change = (next: boolean) => {
    if (!next) return setOpen(false);
    cameFrom.current = document.activeElement as HTMLElement | null;
    goingTo.current = null;
    if (Box) setOpen(true);
    // Without a connection the box can't load. The page stays as it is, and the next press tries again.
    else loadSearch().then(() => setOpen(true), fail);
  };
  useEffect(() => {
    openBox = () => change(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) change(!open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const choose = (to: string) => {
    goingTo.current = to === path() ? null : to;
    setOpen(false);
    if (goingTo.current) go(to);
    else cameFrom.current = null;
  };
  const onClosed = (e: Event) => {
    e.preventDefault();
    // A new page takes the focus itself.
    if (goingTo.current) return;
    if (cameFrom.current) cameFrom.current.focus({ preventScroll: true });
    else arrive();
  };

  return Box ? <Box open={open} onOpenChange={change} onGo={choose} onClosed={onClosed} /> : null;
}
