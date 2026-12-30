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
import { Ask, EndAfterReading, Points, Prose, Sides } from "./parts";

const FIRST = "Because ";

export default function Choose({ drill }: { drill: Extract<OfKind<"choose">, { options: unknown[] }> }) {
  const [pick, setPick] = useState<number | null>(null);
  const [why, setWhy] = useDraft(drill.id, FIRST);
  const [phase, setPhase] = useState<"write" | "mine" | "both">("write");
  const chosen = pick === null ? null : drill.options[pick]!;
  const reason = why.trim() === FIRST.trim() ? "" : why.trim();

  if (phase === "write" || !chosen) return (
    <Sides drill={drill} task={<><Prose lines={drill.intro} /><Ask text={drill.ask} /></>}>
      <fieldset>
        <legend className="sr-only">Your choice</legend>
        <div className="grid gap-3">
          {drill.options.map((o, i) => (
            <label key={o.name} className="flex cursor-pointer gap-3 rounded-lg border border-control-border bg-background px-4 py-4 transition-colors hover:bg-accent has-checked:border-ring has-checked:bg-primary-soft has-checked:inset-ring has-checked:inset-ring-ring has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring">
              <input type="radio" name="option" className="mt-1 size-[1.125rem] shrink-0 accent-primary outline-none" checked={pick === i} onChange={() => { sound("choose"); setPick(i); }} />
              <span><span className="type-row">{o.name}</span><span className="block text-[1rem] leading-normal">{o.text}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      {chosen ? (
        <div className="flex max-w-2xl animate-fade flex-col gap-4">
          <label htmlFor="why" className="font-semibold">Why do you choose “{chosen.name}”?</label>
          <textarea id="why" className="field min-h-24" maxLength={4000} value={why} onChange={(e) => setWhy(e.target.value)} />
          <BoxNotes name={`work.${drill.id}`} />
          <div><Button onClick={() => { sound("next"); setPhase("mine"); }}>Compare my reasons</Button></div>
        </div>
      ) : null}
    </Sides>
  );

  const other = drill.options.filter((o) => o !== chosen);
  return (
    <Sides drill={drill} task={<><Prose lines={drill.intro} /><Ask key={chosen.name} arrive text={`You chose: ${chosen.name}`} /><p>{chosen.text}</p></>}>
      <AnswerReview stacked parts={chosen.points.map((text) => ({ text }))} answer={reason} prompt={interviewPrompt(plain([...drill.intro, ...drill.options.map((o) => `${o.name}: ${o.text}`), drill.ask].join(" ")), reason ? `${chosen.name}. ${reason}` : "", chosen.points.map(plain))} />
      {phase === "mine" ? <div><Button onClick={() => { sound("finished"); finishDrill(drill.id); setPhase("both"); }}>See the other side</Button></div> : (
        <>
          {other.map((o) => (
            <section key={o.name} className="flex animate-fade flex-col gap-3 border-t pt-6">
              <Ask id="other" arrive text={`If you choose the other one: ${o.name}`} />
              <Points points={o.points} />
            </section>
          ))}
          <Prose lines={drill.closing} />
          <EndAfterReading drill={drill} />
        </>
      )}
    </Sides>
  );
}
