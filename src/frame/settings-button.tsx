import { Settings2Icon } from "lucide-react";
import { type ComponentType, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";
import { IconButton } from "@/components/icon-button";
import type { SettingsProps } from "./settings";

let Box: ComponentType<SettingsProps> | null = null;
const load = () => import("./settings").then((m) => { Box = m.default; });
const preload = () => void load().catch(() => {});

/** Few readers open this, so the dialog loads when they point at the button. */
export function SettingsButton() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const fail = useLoadFailure();
  const show = () => {
    if (Box) setOpen(true);
    // Without a connection nothing opens, and the next press tries again.
    else load().then(() => setOpen(true), fail);
  };
  return (
    <>
      <IconButton ref={button} label="Study days and saved progress" data-tip-side="top" aria-haspopup="dialog" onClick={show} onMouseEnter={preload} onFocus={preload} onTouchStart={preload}><Settings2Icon /></IconButton>
      {Box ? <Box open={open} onOpenChange={setOpen} onClosed={(e) => { e.preventDefault(); button.current?.focus({ preventScroll: true }); }} /> : null}
    </>
  );
}
