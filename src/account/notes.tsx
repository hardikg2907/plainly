import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notice";
import { dropKept, takeKept } from "./kept";
import type { Kept } from "./progress-data";

export interface Props { name: string; start?: string; show?: (text: string) => string; kept: readonly Kept[] | undefined }

/** The texts that another device replaced, or whose code begins in another way now. */
export default function Notes({ name, start, show = (text) => text, kept }: Props) {
  const box = useRef<HTMLDivElement>(null);
  // The button that was pressed goes away with its text.
  const stay = () => box.current?.focus({ preventScroll: true });
  const use = (at: number) => { stay(); takeKept(name, at, start); notify("The text is in the box."); };
  const remove = (at: number) => { stay(); dropKept(name, at); notify("Removed."); };
  return (
    <div ref={box} tabIndex={-1} className="mt-2 flex flex-col gap-3 outline-none">
      {kept?.map((old) => (
        <section key={old.at} aria-label="Another text of yours" className="rounded-[0.625rem] border bg-background px-4 py-3">
          <p className="type-label font-semibold">{start === undefined || old.on === start ? "You also wrote this on another device." : "You wrote this code with other answers."}</p>
          <p className="type-body mt-1 max-h-40 overflow-y-auto break-words whitespace-pre-wrap text-muted-foreground">{show(old.text)}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => use(old.at)}>Use this text</Button>
            <Button variant="ghost" size="sm" onClick={() => remove(old.at)}>Remove</Button>
          </div>
        </section>
      ))}
    </div>
  );
}
