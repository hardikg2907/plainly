import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CircleDashedIcon, LockIcon, XIcon } from "lucide-react";
import { type RefObject, useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { LESSON_LIST as LESSONS } from "@/content/outline";
import { useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";
import { groupsOf, partList, type PartGroup } from "./parts";
import { Picture, usedBoxes } from "./picture";
import { PipeDiagram } from "./pipe";
import { NAMES } from "./pipe-layout";
import { partsOf, ShowText } from "./show";
import { settle } from "./stage";
import type { Shown } from "./use-over";

export interface OverProps { shown: Shown; open: boolean; onClose: () => void; /** What had the focus before. */ from: RefObject<HTMLElement | null> }
type Of<K extends Shown["kind"]> = Extract<Shown, { kind: K }>;

/** The panel itself takes the focus. On the close button, its small label would take the first Escape. */
const onPanel = (e: Event) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); };

export default function Over({ shown, open, onClose, from }: OverProps) {
  // After a jump, the new step has the focus already.
  const left = useRef(false);
  const closing = (e: Event) => { e.preventDefault(); if (!left.current) from.current?.focus(); left.current = false; };
  const change = (next: boolean) => { if (!next) onClose(); };
  if (shown.kind === "read") {
    const leave = (go: () => void) => { left.current = true; onClose(); go(); };
    return <Sheet open={open} onOpenChange={change}><SheetContent aria-describedby={undefined} onOpenAutoFocus={onPanel} onCloseAutoFocus={closing} className="right-0 left-auto w-[29rem] max-w-full border-r-0 border-l bg-popover data-[state=closed]:animate-fade-out data-[state=open]:animate-from-right"><Read {...shown} leave={leave} /></SheetContent></Sheet>;
  }
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent aria-describedby={undefined} onOpenAutoFocus={shown.kind === "again" ? undefined : onPanel} onCloseAutoFocus={closing} className={shown.kind === "again" ? "lesson-again" : "grid-cols-[minmax(0,1fr)] sm:max-w-[60rem]"}>
        {shown.kind === "again" ? <Again {...shown} onClose={onClose} /> : <System {...shown} />}
      </DialogContent>
    </Dialog>
  );
}

function System({ lesson, pipe }: Of<"system">) {
  const used = usedBoxes(lesson);
  return (
    <>
      <DialogTitle>The whole system</DialogTitle>
      <p className="type-body text-muted-foreground">{pipe?.focus ? <>This part of the lesson is about the box “{NAMES[pipe.focus]}”.</> : "This is how a question becomes an answer."}</p>
      <div className="pt-3 pb-1"><PipeDiagram pipe={{ show: used.filter((n) => !(n === "search" && used.includes("meaning"))), focus: pipe?.focus, notes: undefined }} /></div>
    </>
  );
}

/** The reader goes through the thoughts at their own speed, and comes back to the question. */
function Again({ lesson, step, onClose }: Of<"again"> & { onClose: () => void }) {
  const show = lesson.steps[step]!;
  const [{ beat, still }, setPlace] = useState({ beat: 0, still: false });
  const root = useRef<HTMLDivElement>(null);
  if (show.kind !== "show") return null;
  const last = beat === show.beats.length - 1;
  const next = () => {
    if (settle(root.current?.querySelector("[data-moves]") ?? null)) return;
    if (last) onClose();
    else setPlace({ beat: beat + 1, still: false });
  };
  const back = () => { if (beat) setPlace({ beat: beat - 1, still: true }); };
  return (
    <div ref={root} className="flex min-h-0 flex-1 flex-col" onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "Backspace") back(); }}>
      <DialogTitle className="sr-only">The picture again: {show.title}</DialogTitle>
      <div className="lesson-sides lesson-story">
        <section aria-label="The thoughts again" className="lesson-text"><ShowText step={show} beat={beat} still={still} /></section>
        <Picture lesson={lesson} moment={{ step, at: beat }} before={beat ? { step, at: beat - 1 } : undefined} replay={0} still={still} answered={false} />
      </div>
      <div className="flex items-center gap-3 border-t px-6 py-3.5 max-[599px]:px-4">
        <IconButton label="One thought back" variant="outline" disabled={!beat} onClick={back}><ArrowLeftIcon /></IconButton>
        <Button autoFocus onClick={next}>{last ? "Back to the question" : "Continue"}</Button>
        <p className="type-label text-muted-foreground">{beat + 1} of {show.beats.length}</p>
      </div>
    </div>
  );
}

/** Only the list itself moves. scrollIntoView would also move the page behind the panel, which is still coming in. */
const showPlace = (el: HTMLElement | null) => {
  const box = el?.closest<HTMLElement>("[data-list]");
  if (box) box.scrollTop += Math.max(0, el!.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom);
};

const row = "grid w-full grid-cols-[1.25rem_minmax(0,1fr)_1.25rem] items-start gap-x-3 px-6 py-3 text-left";
function Read({ lesson, here, seen, why, read, onJump, onRead, leave }: Of<"read"> & { leave: (go: () => void) => void }) {
  const at = LESSONS.findIndex((l) => l.id === lesson.id), before = LESSONS[at - 1], after = at < 0 ? undefined : LESSONS[at + 1];
  const parts = partList(lesson), step = read ? lesson.steps[read.step - 1] : undefined;
  const built = useSelect((p) => p.builds[lesson.id]);
  const list = ({ name, from, parts: some }: PartGroup) => (
      <ol key={name} aria-label={name || undefined} className="py-2">
        {some.map((part, n) => {
          const i = from + n, skipped = part.build !== undefined && !built?.[part.build];
          const shut = i >= seen, now = i + 1 === here, past = !shut && !now;
          const inside = (
            <>
              <span aria-hidden="true" className="font-semibold text-muted-foreground">{i + 1}</span>
              <span className="min-w-0">
                <span className={cn("block", shut ? "text-muted-foreground" : "font-semibold")}>{part.title}</span>
                {past && skipped ? <span className="type-label block text-muted-foreground">Not built yet</span> : past && part.keep ? <span className="type-label block text-muted-foreground"><RichText text={part.keep} words={false} /></span> : null}
                {now ? <span className="type-label block font-medium text-primary-ink">You are here</span> : null}
              </span>
              {shut ? <LockIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.0625rem] text-muted-foreground" /> : past && skipped ? <CircleDashedIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.125rem] text-muted-foreground" /> : past ? <CheckIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.125rem] text-good" strokeWidth={2.4} /> : null}
            </>
          );
          return (
            <li key={part.title} ref={now ? showPlace : undefined} className={cn(now && "bg-primary-soft/60")}>
              {shut ? <div className={row}>{inside}<span className="sr-only">, closed</span></div>
                : <button type="button" aria-current={now ? "step" : undefined} onClick={() => leave(() => onJump(part))} className={cn(row, "transition-colors hover:bg-muted focus-visible:-outline-offset-2")}>{inside}</button>}
              {now && read && step?.kind === "show" ? (
                <ol aria-label="The thoughts of this part" className="pr-6 pb-3 pl-14">
                  {step.beats.slice(0, read.beat + 1).map((b, k) => (
                    <li key={b.say}><button type="button" onClick={() => leave(() => onRead?.(read.step, k))} className="type-body w-full border-t py-2.5 text-left text-pretty hover:text-primary-ink"><RichText text={partsOf(b.say).join(" ")} words={false} /></button></li>
                  ))}
                </ol>
              ) : null}
            </li>
          );
        })}
      </ol>
  );
  return (
    <>
      <div className="flex items-center justify-between border-b py-3 pr-3 pl-6">
        <SheetTitle>What you have read</SheetTitle>
        <SheetClose asChild><IconButton label="Close"><XIcon /></IconButton></SheetClose>
      </div>
      <div data-list="" className="min-h-0 flex-1 overflow-y-auto">
        {groupsOf(lesson).map((g) => (g.name ? <section key={g.name}><h3 className="type-label border-b bg-panel px-6 py-2 font-semibold text-muted-foreground">{g.name}</h3>{list(g)}</section> : list(g)))}
      </div>
      {seen < parts.length ? <p className="type-label flex gap-2.5 border-t px-6 py-3 text-muted-foreground"><LockIcon aria-hidden="true" className="mt-[0.1875rem] size-4 shrink-0" />{why}</p> : null}
      <nav aria-label="Other lessons" className="type-label grid grid-cols-2 border-t font-medium [&>a]:flex [&>a]:min-h-14 [&>a]:items-center [&>a]:gap-2 [&>a]:px-5 [&>a]:py-2.5 [&>a]:text-primary-ink [&>a:hover]:bg-muted [&>a:focus-visible]:-outline-offset-2">
        {before ? <Link to={`/lesson/${before.id}`}><ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0" /><span><span className="type-small block font-normal text-muted-foreground">Previous lesson<span className="sr-only">: </span></span>{before.title}</span></Link> : <span />}
        {after ? <Link to={`/lesson/${after.id}`} className="justify-end border-l text-right"><span><span className="type-small block font-normal text-muted-foreground">Next lesson<span className="sr-only">: </span></span>{after.title}</span><ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" /></Link> : null}
      </nav>
    </>
  );
}
