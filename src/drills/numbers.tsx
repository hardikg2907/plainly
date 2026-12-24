import { useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { finishDrill } from "@/lib/store";
import type { OfKind } from "./kinds";
import { close, readAmount } from "./logic";
import { Ask, DrillEnd, Hint, Verdict } from "./parts";

export default function Numbers({ drill }: { drill: OfKind<"numbers"> }) {
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const last = index === drill.parts.length - 1;
  return (
    <>
      <Part key={index} drill={drill} index={index} onAnswer={() => { if (last) { finishDrill(drill.id); setFinished(true); } }} onNext={last ? undefined : () => setIndex(index + 1)} />
      {finished ? <DrillEnd drill={drill} /> : null}
    </>
  );
}

function Part({ drill, index, onAnswer, onNext }: { drill: OfKind<"numbers">; index: number; onAnswer: () => void; onNext?: () => void }) {
  const part = drill.parts[index]!;
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState<{ n: number; count: number } | null>(null);
  const [unread, setUnread] = useState(false);
  const [hint, setHint] = useState(false);
  const [state, setState] = useState<"open" | "right" | "shown">("open");
  const answer = (how: "right" | "shown") => { setState(how); onAnswer(); };
  const check = () => {
    const n = readAmount(text, part.unit);
    setUnread(n === null);
    if (n === null) return;
    if (close(n, part)) answer("right");
    else setWrong({ n, count: (wrong?.count ?? 0) + 1 });
  };

  return (
    <section aria-labelledby="ask" className="flex flex-col gap-5">
      <div>
        <p className="mb-1 text-[14px] text-muted-foreground">Calculation {index + 1} of {drill.parts.length}</p>
        <Ask text={part.ask} arrive={index > 0} />
      </div>
      {state === "open" ? (
        <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); check(); }}>
          <div className="flex items-baseline gap-3">
            <input className="field max-w-40" inputMode="decimal" autoComplete="off" aria-labelledby="ask" aria-describedby="unit" aria-invalid={unread} value={text} onChange={(e) => { setText(e.target.value); setUnread(false); }} />
            <span id="unit" className="font-serif text-[19px]">{part.unit}</span>
          </div>
          <div aria-live="polite" className="flex max-w-xl flex-col gap-4">
            {unread ? <p className="text-bad">Type a number, such as 1,650 or 3.1.</p> : null}
            {wrong && !unread ? <Verdict key={wrong.count} right={false} title="Not quite.">{wrong.n.toLocaleString("en-US")} is too {wrong.n > part.value ? "high" : "low"}. Try again.</Verdict> : null}
            {hint ? <Hint text={part.hint} /> : null}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit">Check</Button>
            {hint ? null : <Button variant="ghost" onClick={() => setHint(true)}>Hint</Button>}
            {wrong && wrong.count >= 2 ? <Button variant="outline" onClick={() => answer("shown")}>Show me</Button> : null}
          </div>
        </form>
      ) : (
        <div className="flex animate-fade flex-col gap-4">
          <div aria-live="polite" className="flex flex-col gap-4">
            <Verdict right={state === "right" || undefined} title={state === "right" ? `Yes, ${text.trim()} is close enough.` : "This is how to get there."}>
              <span className="font-mono text-[15px]">{part.work}</span>
            </Verdict>
            <p className="prose-teach"><RichText text={part.then} /></p>
          </div>
          {onNext ? <div><Button autoFocus onClick={onNext}>Next calculation</Button></div> : null}
        </div>
      )}
    </section>
  );
}
