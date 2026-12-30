import { useState } from "react";
import { BoxNotes } from "@/account/box-notes";
import { AnswerReview } from "@/components/answer-review";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { interviewPrompt } from "@/lib/ask";
import { plain } from "@/lib/markup";
import { finishDrill } from "@/lib/store";
import { useDraft } from "./draft";
import { sound } from "@/sound/play";
import type { OfKind } from "./kinds";
import { Ask, DrillEnd, Prose, Sides, Timer, useTimer } from "./parts";

/** The notes are saved as one text, with a separator that nobody types. */
const GAP = "\u001f";

export default function Design({ drill }: { drill: OfKind<"design"> }) {
  const { parts } = drill;
  const timer = useTimer(drill.seconds);
  const [saved, save] = useDraft(drill.id, "");
  const [at, setAt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const notes = saved.split(GAP);
  const note = (i: number) => notes[i] ?? "";
  const write = (i: number, text: string) => {
    const all = parts.map((_, n) => (n === i ? text.replaceAll(GAP, "") : note(n)));
    save(all.some(Boolean) ? all.join(GAP) : "");
  };

  if (at === null) return (
    <Sides drill={drill} task={<div className="flex flex-col gap-5 min-[900px]:sticky min-[900px]:top-7"><Prose lines={drill.intro} /><Ask text={drill.ask} /></div>}>
      <div className="sticky top-0 z-10 -mt-2 flex flex-wrap items-center gap-x-4 gap-y-3 border-b bg-panel py-3 max-[899px]:top-14">
        <div className="min-w-40 flex-1"><Timer left={timer.left} seconds={drill.seconds} over="Time is up. Finish the box you are in." /></div>
        {timer.started ? null : <Button onClick={timer.start}>Start the timer</Button>}
        <Button variant={timer.started ? "default" : "ghost"} onClick={() => { sound("next"); setAt(0); window.scrollTo(0, 0); }}>Compare my design</Button>
      </div>
      <div className="grid gap-x-6 gap-y-6 min-[1100px]:grid-cols-2">
        {parts.map((p, i) => (
          <div key={p.name}>
            <label htmlFor={`note-${i}`}><span className="type-row">{p.name}</span><span className="block text-muted-foreground">{p.ask}</span></label>
            <textarea id={`note-${i}`} className="field mt-2 min-h-24" maxLength={3000} value={note(i)} onChange={(e) => write(i, e.target.value)} />
          </div>
        ))}
      </div>
      <BoxNotes name={`work.${drill.id}`} show={(text) => text.split(GAP).filter(Boolean).join("\n")} />
    </Sides>
  );

  const part = parts[at]!;
  const last = at === parts.length - 1;
  const mine = parts.map((p, i) => (note(i).trim() ? `${p.name}: ${note(i).trim()}` : "")).filter(Boolean).join("\n");
  const prompt = interviewPrompt(plain(drill.ask).replace(/^“|”$/g, ""), mine, parts.flatMap((p) => p.points.map((x) => `${p.name}: ${plain(x)}`)));
  const move = (to: number) => { if (to > at) sound("next"); setAt(to); window.scrollTo(0, 0); };
  return (
    <Sides drill={drill} task={
      <>
        <div>
          <p className="mb-1 type-label text-muted-foreground">Part {at + 1} of {parts.length}</p>
          <Ask key={at} arrive text={part.name} />
          <p className="mt-1">{part.ask}</p>
        </div>
        <p className="type-label text-muted-foreground">The task was: <RichText text={drill.ask} /></p>
      </>
    }>
      <AnswerReview stacked key={part.name} parts={part.points.map((text) => ({ text }))} answer={note(at)} prompt={last ? prompt : undefined} />
      {finished ? (
        <DrillEnd drill={drill}>
          <p className="prose-teach">You don’t need every point in ten minutes. Pick one part that you left out, and explain it out loud.</p>
        </DrillEnd>
      ) : (
        <div className="flex flex-wrap gap-3">
          {last ? <Button onClick={() => { sound("finished"); finishDrill(drill.id); setFinished(true); }}>Finish the drill</Button> : <Button onClick={() => move(at + 1)}>Next: {parts[at + 1]!.name}</Button>}
          <Button variant="ghost" onClick={() => (at ? move(at - 1) : setAt(null))}>‹ {at ? "Back" : "Back to my notes"}</Button>
        </div>
      )}
    </Sides>
  );
}
