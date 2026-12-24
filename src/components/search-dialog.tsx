import { SearchIcon } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { go, path } from "@/lib/router";
import { arrive } from "@/search/arrive";

const load = () => import("@/search/search-panel");
const SearchPanel = lazy(load);
const preload = () => void load().catch(() => {});
const KEY = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

/** Set `button={false}` on a screen without the top bar. The shortcut still works there. */
export function SearchDialog({ button = true }: { button?: boolean }) {
  const [open, setOpen] = useState(false);
  const cameFrom = useRef<HTMLElement | null>(null);
  const goingTo = useRef<string | null>(null);

  const change = (next: boolean) => {
    if (next) {
      cameFrom.current = document.activeElement as HTMLElement | null;
      goingTo.current = null;
    }
    setOpen(next);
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

  return (
    <>
      {button ? (
        <Button variant="ghost" size="sm" className="max-sm:px-2.5" aria-label="Search" aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K" onClick={() => change(true)} onMouseEnter={preload} onFocus={preload}>
          <SearchIcon />
          <kbd className="hidden font-sans text-[14px] sm:inline">{KEY}</kbd>
        </Button>
      ) : null}
      <Dialog open={open} onOpenChange={change}>
        <DialogContent onCloseAutoFocus={onClosed} className="top-4 block translate-y-0 overflow-hidden p-0 sm:top-[12vh] sm:max-w-2xl [&>[data-slot=dialog-close]]:top-5">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">Search lessons, drills, take-homes, words, interview questions and pages.</DialogDescription>
          <Suspense fallback={<p className="flex h-14 items-center px-5 text-muted-foreground">Loading search…</p>}>
            <SearchPanel onGo={choose} />
          </Suspense>
        </DialogContent>
      </Dialog>
    </>
  );
}
