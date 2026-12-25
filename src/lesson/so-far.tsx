import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, ListIcon, LockIcon } from "lucide-react";
import { useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LESSONS } from "@/content/lessons";
import type { Lesson } from "@/content/types";
import { cn } from "@/lib/utils";
import { type LessonPart, partList } from "./parts";

export const KeptLines = ({ lines }: { lines: string[] }) => (
  <ol className="flex flex-col gap-3">
    {lines.map((line, i) => (
      <li key={line} className="flex gap-3 type-body">
        <span aria-hidden="true" className="w-4 shrink-0 font-semibold text-muted-foreground">{i + 1}</span>
        <span><RichText text={line} words={false} /></span>
      </li>
    ))}
  </ol>
);

interface Props {
  lesson: Lesson;
  /** The part on screen, from 1, or 0 when the lesson is done. */
  here: number;
  /** How many parts are open. */
  seen: number;
  /** Why the others are closed. */
  why: string;
  onJump: (part: LessonPart) => void;
}

const row = "grid w-full grid-cols-[1.25rem_minmax(0,1fr)_1.25rem] items-start gap-x-3 px-5 py-2.5 text-left";

/** Every part of the lesson with its main point. A press opens a part that the reader has seen. */
export function Parts({ lesson, here, seen, why, onJump }: Props) {
  const [open, setOpen] = useState(false);
  const jumped = useRef(false);
  const at = LESSONS.indexOf(lesson), before = LESSONS[at - 1], after = LESSONS[at + 1];
  const parts = partList(lesson);
  const press = (part: LessonPart) => { jumped.current = true; setOpen(false); onJump(part); };
  // After a jump the new part has the focus already.
  const closing = (e: Event) => { if (jumped.current) e.preventDefault(); jumped.current = false; };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><IconButton label="Parts of this lesson"><ListIcon /></IconButton></PopoverTrigger>
      <PopoverContent aria-label="Parts of this lesson" side="bottom" align="end" sideOffset={10} collisionPadding={12} onCloseAutoFocus={closing} className="flex max-h-[min(44rem,calc(100dvh-6rem))] w-[27rem] max-w-[calc(100vw-1.5rem)] flex-col p-0">
        <p className="type-row px-5 pt-4 pb-2">Parts of this lesson</p>
        <ol className="min-h-0 flex-1 overflow-y-auto pb-2">
          {parts.map((part, i) => {
            const shut = i >= seen, now = i + 1 === here, past = !shut && !now;
            const inside = (
              <>
                <span aria-hidden="true" className="font-semibold text-muted-foreground">{i + 1}</span>
                <span className="min-w-0">
                  <span className={cn("block", shut ? "text-muted-foreground" : "font-medium")}>{part.title}</span>
                  {past && part.keep ? <span className="type-label block text-muted-foreground"><RichText text={part.keep} words={false} /></span> : null}
                  {now ? <span className="type-label block font-medium text-primary-ink">You are here</span> : null}
                </span>
                {shut ? <LockIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.0625rem] text-muted-foreground" /> : past ? <CheckIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.125rem] text-good" strokeWidth={2.4} /> : null}
              </>
            );
            return (
              <li key={part.title}>
                {shut ? <div className={row}>{inside}<span className="sr-only">, closed</span></div>
                  : <button type="button" aria-current={now ? "step" : undefined} onClick={() => press(part)} className={cn(row, "transition-colors focus-visible:-outline-offset-2", now ? "bg-primary-soft" : "hover:bg-muted")}>{inside}</button>}
              </li>
            );
          })}
        </ol>
        {seen < parts.length ? <p className="type-label flex gap-2.5 border-t px-5 py-3 text-muted-foreground"><LockIcon aria-hidden="true" className="mt-[0.1875rem] size-4 shrink-0" />{why}</p> : null}
        <nav aria-label="Other lessons" className="type-label grid grid-cols-2 border-t font-medium [&>a]:flex [&>a]:min-h-14 [&>a]:items-center [&>a]:gap-2 [&>a]:px-5 [&>a]:py-2.5 [&>a]:text-primary-ink [&>a:hover]:bg-muted [&>a:focus-visible]:-outline-offset-2">
          {before ? <Link to={`/lesson/${before.id}`}><ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0" /><span><span className="type-small block font-normal text-muted-foreground">Previous lesson<span className="sr-only">: </span></span>{before.title}</span></Link> : <span />}
          {after ? <Link to={`/lesson/${after.id}`} className="justify-end border-l text-right"><span><span className="type-small block font-normal text-muted-foreground">Next lesson<span className="sr-only">: </span></span>{after.title}</span><ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" /></Link> : null}
        </nav>
      </PopoverContent>
    </Popover>
  );
}
