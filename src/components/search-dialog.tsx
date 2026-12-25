import { SearchIcon } from "lucide-react";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";
import { IconButton } from "@/components/icon-button";
import { keysOf } from "@/lib/keys";
import { go, path } from "@/lib/router";
import { STATIC } from "@/lib/static";
import { arrive } from "@/search/arrive";
import { cn } from "@/lib/utils";
import type { SearchBoxProps } from "@/search/search-box";

let Box: ComponentType<SearchBoxProps> | null = null;
export const loadSearch = () => import("@/search/search-box").then((m) => { Box = m.default; });
const preload = () => void loadSearch().catch(() => {});
const KEYS = keysOf("K");

let openBox = () => {};

const OPENS = { "aria-haspopup": "dialog", "aria-keyshortcuts": "Meta+K Control+K", onClick: () => openBox(), onMouseEnter: preload, onFocus: preload, onTouchStart: preload } as const;

/** For a narrow bar. The box itself is in the page once. */
export const SearchButton = ({ side, className }: { side?: "right"; className?: string }) => <IconButton label="Search" keys={KEYS} data-tip-side={side} className={className} {...OPENS}><SearchIcon /></IconButton>;

/** Looks like a field and shows its keys, so nobody has to know them. */
export const SearchField = ({ className }: { className?: string }) => (
  <button type="button" className={cn("type-label flex h-10 w-full items-center gap-2.5 rounded-lg border bg-background px-2.5 text-muted-foreground transition-colors hover:text-foreground", className)} {...OPENS}>
    <SearchIcon aria-hidden="true" className="size-[1.125rem]" />Search
    <kbd aria-hidden="true" className="ml-auto rounded border bg-sidebar px-1.5 font-sans text-sm leading-5 font-medium">{STATIC ? <><span className="on-mac">⌘K</span><span className="on-other">Ctrl K</span></> : KEYS}</kbd>
  </button>
);

/** The search box. ⌘K opens it from everywhere, also in a lesson. */
export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const cameFrom = useRef<HTMLElement | null>(null);
  const goingTo = useRef<string | null>(null);
  const then = useRef<(() => void) | undefined>(undefined);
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

  const choose = (to: string, act?: () => void) => {
    then.current = act;
    if (act) return setOpen(false);
    goingTo.current = to === path() ? null : to;
    setOpen(false);
    if (goingTo.current) go(to);
    else cameFrom.current = null;
  };
  const onClosed = (e: Event) => {
    e.preventDefault();
    // A new page takes the focus itself.
    if (goingTo.current) return;
    const act = then.current;
    then.current = undefined;
    if (cameFrom.current) cameFrom.current.focus({ preventScroll: true });
    else arrive();
    // An action starts after the box is gone, so a dialog that it opens gives the focus back to the page.
    act?.();
  };

  return Box ? <Box open={open} onOpenChange={change} onGo={choose} onClosed={onClosed} /> : null;
}
