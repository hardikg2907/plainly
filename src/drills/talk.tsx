import { useState } from "react";
import { AnswerReview } from "@/components/answer-review";
import { Button } from "@/components/ui/button";
import { interviewPrompt } from "@/lib/ask";
import { plain } from "@/lib/markup";
import { finishDrill } from "@/lib/store";
import type { OfKind } from "./kinds";
import { Ask, DrillEnd, Timer, useTimer } from "./parts";

const trimQuotes = (s: string) => plain(s).replace(/^“|”$/g, "");

export default function Talk({ drill }: { drill: OfKind<"talk"> }) {
  const timer = useTimer(drill.seconds);
  const [notes, setNotes] = useState("");
  const [ticks, setTicks] = useState<number[]>([]);
  const [phase, setPhase] = useState<"talk" | "review" | "done">("talk");

  if (phase === "talk") return (
    <>
      <Ask text={drill.ask} />
      <div className="grid gap-8 min-[900px]:grid-cols-2 min-[900px]:gap-12">
        <div className="flex flex-col gap-5">
          <Timer big left={timer.left} seconds={drill.seconds} over="Time is up. Finish your sentence." />
          <div className="flex flex-wrap items-center gap-3">
            {timer.started ? <Button autoFocus onClick={() => setPhase("review")}>I have finished</Button> : <Button onClick={timer.start}>Start talking</Button>}
            {timer.started ? null : <span className="text-[14px] text-muted-foreground">Nothing is recorded.</span>}
          </div>
        </div>
        <div>
          <label htmlFor="notes" className="text-[14px] font-semibold text-muted-foreground">Notes, only if you want them</label>
          <textarea id="notes" className="field min-h-28 resize-y" maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>
    </>
  );
  return (
    <>
      <Ask key="review" arrive text={drill.ask} />
      <AnswerReview parts={drill.points.map((text) => ({ text }))} answer={notes.trim() || "You said it out loud, without notes."} ticks={ticks} onTicks={setTicks} />
      {phase === "review" ? <div><Button onClick={() => { finishDrill(drill.id); setPhase("done"); }}>Finish the drill</Button></div> : (
        <DrillEnd drill={drill} prompt={interviewPrompt(trimQuotes(drill.ask), notes)}>
          <p className="prose-teach">You said {ticks.length} of {drill.points.length} parts. {ticks.length === drill.points.length ? "That is a strong answer." : "Say it once more now, with the missing parts."}</p>
        </DrillEnd>
      )}
    </>
  );
}
