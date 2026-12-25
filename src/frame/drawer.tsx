import { XIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { path as address } from "@/lib/router";
import { SideMenu } from "./side-menu";

export interface DrawerProps { path: string; open: boolean; onOpenChange: (open: boolean) => void; onClosed: (e: Event) => void }

export default function Drawer({ path, open, onOpenChange, onClosed }: DrawerProps) {
  // A link to the page that is already open changes no address, so the click itself closes the drawer.
  const pressed = (e: React.MouseEvent) => { const link = (e.target as Element).closest<HTMLAnchorElement>("a[href^='#']"); if (link?.hash.slice(1) === address()) onOpenChange(false); };
  // Without a target of its own, the focus would skip all links and land on the theme button.
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }} onCloseAutoFocus={onClosed} onClick={pressed}>
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Pages, chapters and settings.</SheetDescription>
        <SideMenu path={path} />
        <SheetClose asChild><IconButton label="Close the menu" className="absolute top-4 right-2.5"><XIcon /></IconButton></SheetClose>
      </SheetContent>
    </Sheet>
  );
}
