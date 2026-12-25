import { MenuIcon } from "lucide-react";
import { type ComponentType, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";
import { IconButton } from "@/components/icon-button";
import { SearchButton } from "@/components/search-dialog";
import { useMedia } from "@/lib/media";
import type { DrawerProps } from "./drawer";
import { Name, SideMenu } from "./side-menu";

let Drawer: ComponentType<DrawerProps> | null = null;
const load = () => import("./drawer").then((m) => { Drawer = m.default; });
const preload = () => void load().catch(() => {});

/** Below 900 px: the name in a top bar, and the menu behind a button. */
function NarrowBar({ path }: { path: string }) {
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
      <SearchButton />
      {Drawer ? <Drawer path={path} open={openOn === path} onOpenChange={(open) => setOpenOn(open ? path : null)} onClosed={closed} /> : null}
    </header>
  );
}

export function Frame({ path }: { path: string }) {
  const wide = useMedia("(min-width: 900px)");
  return wide ? <aside aria-label="Menu" className="sticky top-0 h-dvh border-r"><SideMenu path={path} /></aside> : <NarrowBar path={path} />;
}
