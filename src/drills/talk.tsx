import { useState } from "react";
import { BoxNotes } from "@/account/box-notes";
import { AnswerReview } from "@/components/answer-review";
import { Button } from "@/components/ui/button";
import { interviewPrompt } from "@/lib/ask";
import { plain } from "@/lib/markup";
import { finishDrill } from "@/lib/store";
import { useDraft } from "./draft";
import { sound } from "@/sound/play";
import type { OfKind } from "./kinds";
import { Ask, DrillEnd, Prose, Sides, Timer, useTimer } from "./parts";

const trimQuotes = (s: string) => plain(s).replace(/^“|”$/g, "");

export default function Talk({ drill }: { drill: OfKind<"talk"> }) {
  const timer = useTimer(drill.seconds);
  const [notes, setNotes] = useDraft(drill.id, "");
  const [done, setDone] = useState(false);

  if (!done) return (
    <Sides drill={drill} task={<><Prose lines={drill.intro} /><Ask text={drill.ask} /></>}>
      <div className="flex flex-1 flex-col gap-9">
        <div className="flex flex-col gap-5">
          <Timer big left={timer.left} seconds={drill.seconds} over="Time is up. Finish your sentence." />
          <div className="flex flex-wrap items-center gap-3">
            {timer.started ? <Button autoFocus onClick={() => { sound("finished"); finishDrill(drill.id); setDone(true); }}>I have finished</Button> : <Button onClick={() => { sound("next"); timer.start(); }}>Start talking</Button>}
            {timer.started ? null : <span className="type-label text-muted-foreground">Nothing is recorded.</span>}
          </div>
        </div>
        <div className="flex flex-1 flex-col">
          <label htmlFor="notes" className="type-label mb-1.5 block font-medium">Notes, only if you want them</label>
          <textarea id="notes" className="field min-h-36 flex-1" maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <BoxNotes name={`work.${drill.id}`} />
        </div>
      </div>
    </Sides>
  );
  return (
    <Sides drill={drill} task={<Ask key="review" arrive text={drill.ask} />}>
      <AnswerReview stacked parts={drill.points.map((text) => ({ text }))} answer={notes} prompt={interviewPrompt(trimQuotes(drill.ask), notes, drill.points.map(plain))} />
      <DrillEnd drill={drill}>
        <p className="prose-teach">Say it once more now, with anything that you left out.</p>
      </DrillEnd>
    </Sides>
  );
}
