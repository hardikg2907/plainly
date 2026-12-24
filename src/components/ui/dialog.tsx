import { XIcon } from "lucide-react";
import { Slot } from "@/components/ui/slot";
import { type ComponentProps, createContext, type PointerEvent, type ReactNode, use, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/*
 * Built on the browser's own <dialog>, which keeps the focus inside and makes the page behind it inert.
 * Today shows a dialog, and a library for it would be a sixth of the first page's JavaScript.
 */
interface State { open: boolean; setOpen: (open: boolean) => void; id: string }
const Context = createContext<State>({ open: false, setOpen: () => {}, id: "" });

function Dialog({ open: given, onOpenChange, children }: { open?: boolean; onOpenChange?: (open: boolean) => void; children?: ReactNode }) {
  const [own, setOwn] = useState(false);
  const id = useId();
  const setOpen = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  return <Context value={{ open: given ?? own, setOpen, id }}>{children}</Context>;
}

type ButtonProps = ComponentProps<"button"> & { asChild?: boolean };

function DialogTrigger({ asChild, onClick, ...props }: ButtonProps) {
  const { open, setOpen } = use(Context);
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="dialog-trigger" type="button" aria-haspopup="dialog" aria-expanded={open} onClick={(e) => { onClick?.(e); setOpen(true); }} {...props} />;
}

function DialogClose({ asChild, onClick, ...props }: ButtonProps) {
  const { setOpen } = use(Context);
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="dialog-close" type="button" onClick={(e) => { onClick?.(e); setOpen(false); }} {...props} />;
}

interface ContentProps extends ComponentProps<"dialog"> {
  /** Runs when the dialog is gone. Call `preventDefault()` to place the focus yourself. */
  onCloseAutoFocus?: (e: Event) => void;
}

function DialogContent(props: ContentProps) {
  const { open } = use(Context);
  const [here, setHere] = useState(open);
  // It stays on the page after `open` turns false, until its closing movement ends.
  if (open && !here) setHere(true);
  return here ? <Box {...props} onGone={() => setHere(false)} /> : null;
}

function Box({ className, children, onCloseAutoFocus, onGone, ...props }: ContentProps & { onGone: () => void }) {
  const { open, setOpen, id } = use(Context);
  const box = useRef<HTMLDialogElement>(null);
  const before = useRef<Element | null>(null);

  useLayoutEffect(() => {
    const el = box.current!;
    // React has already focused an autoFocus field inside, so that is not where the reader came from.
    before.current ??= el.contains(document.activeElement) ? null : document.activeElement;
    const inside = el.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
    // The test browser has no showModal.
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    inside?.focus();
    if (!el.contains(document.activeElement)) el.querySelector<HTMLElement>("input, textarea, button, a[href]")?.focus();
  }, []);

  useLayoutEffect(() => {
    if (open) return;
    let stopped = false;
    const leave = () => {
      if (stopped) return;
      onGone();
      const e = new Event("closeautofocus", { cancelable: true });
      const back = before.current;
      // After React has removed the dialog. Until then the page behind it takes no focus.
      queueMicrotask(() => {
        onCloseAutoFocus?.(e);
        if (!e.defaultPrevented && back instanceof HTMLElement) back.focus({ preventScroll: true });
      });
    };
    const moving = box.current?.getAnimations?.() ?? [];
    if (moving.length) void Promise.allSettled(moving.map((a) => a.finished)).then(leave);
    else leave();
    return () => { stopped = true; };
  }, [open]);

  const onPointerDown = (e: PointerEvent<HTMLDialogElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (e.target === e.currentTarget && !inside) setOpen(false);
  };

  return (
    <dialog
      ref={box}
      role="dialog"
      data-slot="dialog-content"
      data-state={open ? "open" : "closed"}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onPointerDown={onPointerDown}
      onCancel={(e) => { e.preventDefault(); setOpen(false); }}
      onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setOpen(false); } }}
      className={cn(
        "fixed top-[50%] left-[50%] z-50 m-0 grid max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 overflow-y-auto rounded-[10px] border bg-popover p-6 text-popover-foreground shadow-lg outline-none backdrop:bg-overlay data-[state=closed]:animate-pop-out data-[state=closed]:backdrop:animate-fade-out data-[state=open]:animate-pop-in data-[state=open]:backdrop:animate-fade sm:max-w-lg",
        className,
      )}
      {...props}
    >
      {children}
      <DialogClose className="absolute top-3 right-3 grid size-8 place-content-center rounded-full text-muted-foreground transition-[color,background-color,scale] duration-150 hover:bg-accent hover:text-foreground active:scale-90 [&_svg]:size-4">
        <XIcon />
        <span className="sr-only">Close</span>
      </DialogClose>
    </dialog>
  );
}

function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="dialog-footer" className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
}

function DialogTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 id={`${use(Context).id}-title`} data-slot="dialog-title" className={cn("text-lg leading-none font-semibold", className)} {...props} />;
}

function DialogDescription({ className, ...props }: ComponentProps<"p">) {
  return <p id={`${use(Context).id}-text`} data-slot="dialog-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger };
