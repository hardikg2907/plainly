import { useState } from "react";
import { AnswerReview } from "@/components/answer-review";
import { Button } from "@/components/ui/button";
import { interviewPrompt } from "@/lib/ask";
import { plain } from "@/lib/markup";
import { finishDrill } from "@/lib/store";
import { useDraft } from "./draft";
import type { OfKind } from "./kinds";
import { Ask, DrillEnd, Timer, useTimer } from "./parts";

/** The notes are saved as one text, with a separator that nobody types. */
const GAP = "\u001f";

export default function Design({ drill }: { drill: OfKind<"design"> }) {
  const { parts } = drill;
  const timer = useTimer(drill.seconds);
  const [saved, save] = useDraft(drill.id, "");
  const [ticks, setTicks] = useState<Record<number, number[]>>({});
  const [at, setAt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const notes = saved.split(GAP);
  const note = (i: number) => notes[i] ?? "";
  const write = (i: number, text: string) => {
    const all = parts.map((_, n) => (n === i ? text.replaceAll(GAP, "") : note(n)));
    save(all.some(Boolean) ? all.join(GAP) : "");
  };

  if (at === null) return (
    <>
      <Ask text={drill.ask} />
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-b bg-background py-3">
        <div className="min-w-40 flex-1"><Timer left={timer.left} seconds={drill.seconds} over="Time is up. Finish the box you are in." /></div>
        {timer.started ? null : <Button onClick={timer.start}>Start the timer</Button>}
        <Button variant={timer.started ? "default" : "ghost"} onClick={() => { setAt(0); window.scrollTo(0, 0); }}>Compare my design</Button>
      </div>
      <div className="grid gap-x-12 gap-y-7 min-[900px]:grid-cols-2">
        {parts.map((p, i) => (
          <div key={p.name}>
            <label htmlFor={`note-${i}`}><span className="font-serif text-[19px] font-semibold">{p.name}</span><span className="block text-muted-foreground">{p.ask}</span></label>
            <textarea id={`note-${i}`} className="field min-h-20 resize-y text-[17px]" maxLength={3000} value={note(i)} onChange={(e) => write(i, e.target.value)} />
          </div>
        ))}
      </div>
    </>
  );

  const part = parts[at]!;
  const last = at === parts.length - 1;
  const said = Object.values(ticks).reduce((a, t) => a + t.length, 0);
  const move = (to: number) => { setAt(to); window.scrollTo(0, 0); };
  return (
    <>
      <div>
        <p className="mb-1 text-[14px] text-muted-foreground">Part {at + 1} of {parts.length}: {part.ask}</p>
        <Ask key={at} arrive text={part.name} />
      </div>
      <AnswerReview key={part.name} parts={part.points.map((text) => ({ text }))} answer={note(at)} ticks={ticks[at] ?? []} onTicks={(t) => setTicks({ ...ticks, [at]: t })} />
      {finished ? (
        <DrillEnd drill={drill} prompt={interviewPrompt(plain(drill.ask).replace(/^“|”$/g, ""), parts.map((p, i) => (note(i).trim() ? `${p.name}: ${note(i).trim()}` : "")).filter(Boolean).join("\n"))}>
          <p className="prose-teach">Your design had {said} of {parts.reduce((a, p) => a + p.points.length, 0)} points. You don’t need all of them in ten minutes. Pick one part that you missed, and explain it out loud.</p>
        </DrillEnd>
      ) : (
        <div className="flex flex-wrap gap-3">
          {last ? <Button onClick={() => { finishDrill(drill.id); setFinished(true); }}>Finish the drill</Button> : <Button onClick={() => move(at + 1)}>Next: {parts[at + 1]!.name}</Button>}
          <Button variant="ghost" onClick={() => (at ? move(at - 1) : setAt(null))}>‹ {at ? "Back" : "Back to my notes"}</Button>
        </div>
      )}
    </>
  );
}
