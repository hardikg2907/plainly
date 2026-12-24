import { SearchIcon } from "lucide-react";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { go, path } from "@/lib/router";
import { arrive } from "@/search/arrive";
import type { SearchBoxProps } from "@/search/search-box";

let Box: ComponentType<SearchBoxProps> | null = null;
export const loadSearch = () => import("@/search/search-box").then((m) => { Box = m.default; });
const preload = () => void loadSearch().catch(() => {});
const KEY = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

/** Set `button={false}` on a screen without the top bar. The shortcut still works there. */
export function SearchDialog({ button = true }: { button?: boolean }) {
  const [open, setOpen] = useState(false);
  const [visit, setVisit] = useState(0);
  const cameFrom = useRef<HTMLElement | null>(null);

  const change = (next: boolean) => {
    if (!next) return setOpen(false);
    cameFrom.current = document.activeElement as HTMLElement | null;
    if (Box) setOpen(true);
    // Without a connection the box can't load. The page stays as it is, and the next press tries again.
    else loadSearch().then(() => setOpen(true), () => {});
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) change(!open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const choose = (to: string) => {
    setOpen(false);
    if (to === path()) {
      cameFrom.current = null;
      return;
    }
    // A new key removes the box at once. While it is open, the new page can't take the focus.
    setVisit(visit + 1);
    go(to);
  };
  const onClosed = (e: Event) => {
    e.preventDefault();
    if (cameFrom.current) cameFrom.current.focus({ preventScroll: true });
    else arrive();
  };

  return (
    <>
      {button ? (
        <Button variant="ghost" size="sm" className="max-sm:size-10 max-sm:p-0" aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K" onClick={() => change(true)} onMouseEnter={preload} onFocus={preload} onTouchStart={preload}>
          <SearchIcon />
          <span className="sr-only">Search</span>
          <kbd aria-hidden="true" className="hidden font-sans text-[14px] sm:inline">{KEY}</kbd>
        </Button>
      ) : null}
      {Box ? <Box key={visit} open={open} onOpenChange={change} onGo={choose} onClosed={onClosed} /> : null}
    </>
  );
}
