import { MenuIcon } from "lucide-react";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";
import { IconButton } from "@/components/icon-button";
import { SearchButton } from "@/components/search-dialog";
import { useMedia, WIDE } from "@/lib/media";
import { STATIC } from "@/lib/static";
import { cn } from "@/lib/utils";
import type { DrawerProps } from "./drawer";
import { toggleMenu, useSmallMenu } from "./menu";
import { Name, SideMenu, SmallMenu } from "./side-menu";

let Drawer: ComponentType<DrawerProps> | null = null;
const load = () => import("./drawer").then((m) => { Drawer = m.default; });
const preload = () => void load().catch(() => {});

interface FrameProps { path: string; /** The page that the menu marks. It changes at the click, before `path` does. */ marked: string; /** The first page has its own menu on a wide screen. */ front?: boolean }

/** Below 900 px: the name in a top bar, and the menu behind a button. */
function NarrowBar({ path, marked }: FrameProps) {
  // The page on which the drawer was opened. A link in it changes the page, and that closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const fail = useLoadFailure();
  const show = () => {
    if (Drawer) setOpenOn(path);
    else load().then(() => setOpenOn(path), fail);
  };
  const closed = (e: Event) => {
    e.preventDefault();
    // After a link, the drawer held the focus while the new page arrived, so its heading gets it now.
    const target = openOn === null ? button.current : document.querySelector<HTMLElement>("h1");
    target?.focus({ preventScroll: true });
  };
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background px-2.5">
      <IconButton ref={button} label="Open the menu" aria-haspopup="dialog" onClick={show} onMouseEnter={preload} onFocus={preload} onTouchStart={preload}><MenuIcon /></IconButton>
      <div className="mr-auto"><Name /></div>
      <SearchButton className="text-primary-ink" />
      {Drawer ? <Drawer path={path} marked={marked} open={openOn === path} onOpenChange={(open) => setOpenOn(open ? path : null)} onClosed={closed} /> : null}
    </header>
  );
}

/** From 900 px: the menu next to the page. The reader can make it small, and it stays as they left it. */
function WideMenu({ path }: { path: string }) {
  const small = useSmallMenu();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "b" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) toggleMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return <MenuBox path={path} small={small} />;
}

const MenuBox = ({ path, small, className }: { path: string; small: boolean; className?: string }) => (
  <aside aria-label="Menu" className={cn("sticky top-0 h-dvh overflow-hidden border-r bg-sidebar transition-[width] duration-200 ease-out", small ? "w-[4.25rem]" : "w-72", className)}>
    {small ? <SmallMenu path={path} /> : <SideMenu path={path} />}
  </aside>
);

/** The written page does not know the screen or the reader's choice, so it holds each form, and index.css shows the right one. */
const EveryMenu = ({ path, front }: { path: string; front?: boolean }) => (
  <>
    <div className="contents min-[900px]:hidden"><NarrowBar path={path} marked={path} /></div>
    {front ? null : <><MenuBox path={path} small={false} className="on-large-menu max-[899px]:hidden" /><MenuBox path={path} small className="on-small-menu max-[899px]:hidden" /></>}
  </>
);

export function Frame({ path, marked, front }: FrameProps) {
  const wide = useMedia(WIDE);
  if (STATIC) return <EveryMenu path={path} front={front} />;
  return wide ? front ? null : <WideMenu path={marked} /> : <NarrowBar path={path} marked={marked} />;
}
