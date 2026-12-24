import { type ComponentType, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";
import type { StudyBoxProps } from "./study-box";

let Box: ComponentType<StudyBoxProps> | null = null;
const load = () => import("./study-box").then((m) => { Box = m.default; });
const preload = () => void load().catch(() => {});

/** Few readers open this, so the dialog loads when they point at the button. */
export function StudyDialog() {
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
      <button ref={button} type="button" aria-haspopup="dialog" className="rounded-sm text-muted-foreground underline underline-offset-4 hover:text-foreground" onClick={show} onMouseEnter={preload} onFocus={preload} onTouchStart={preload}>
        Change study days
      </button>
      {Box ? <Box open={open} onOpenChange={setOpen} onClosed={(e) => { e.preventDefault(); button.current?.focus({ preventScroll: true }); }} /> : null}
    </>
  );
}
