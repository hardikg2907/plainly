import { CheckIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { seen, showResult } from "@/lesson/seen";
import { finishDrill } from "@/lib/store";
import { sound } from "@/sound/play";
import type { OfKind } from "./kinds";
import { close, readAmount } from "./logic";
import { Ask, EndAfterReading, Hint, Prose, Sides, Verdict } from "./parts";

type NumbersDrill = OfKind<"numbers">;

export default function Numbers({ drill }: { drill: NumbersDrill }) {
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const last = index === drill.parts.length - 1;
  return (
    <Part key={index} drill={drill} index={index} onAnswer={() => { if (last) { finishDrill(drill.id); setFinished(true); } }} onNext={last ? undefined : () => { sound("part"); setIndex(index + 1); }}>
      {finished ? <EndAfterReading drill={drill} /> : null}
    </Part>
  );
}

/** All calculations of the drill, so the reader sees what is done and what comes. */
const Steps = ({ drill, at }: { drill: NumbersDrill; at: number }) => (
  <ol aria-label="All calculations" className="type-label mt-auto divide-y border-t pt-1">
    {drill.parts.map((part, i) => (
      <li key={part.ask} aria-current={i === at ? "step" : undefined} className="grid grid-cols-[1.375rem_minmax(0,1fr)] gap-x-2.5 py-2.5">
        <span className="font-semibold text-muted-foreground">{i < at ? <CheckIcon aria-hidden="true" className="mt-0.5 size-[1.125rem] text-good" strokeWidth={2.4} /> : i + 1}</span>
        {i < at ? <span><span className="sr-only">Done: </span><span className="font-mono">{part.work}</span></span> : <span className={i === at ? "font-medium" : "text-muted-foreground"}>{i === at ? "You are here" : "Comes after this one"}</span>}
      </li>
    ))}
  </ol>
);

function Part({ drill, index, onAnswer, onNext, children }: { drill: NumbersDrill; index: number; onAnswer: () => void; onNext?: () => void; children: ReactNode }) {
  const part = drill.parts[index]!;
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState<{ n: number; count: number } | null>(null);
  const [unread, setUnread] = useState(false);
  const [hint, setHint] = useState(false);
  const [state, setState] = useState<"open" | "right" | "shown">("open");
  const answer = (how: "right" | "shown") => {
    // The last calculation finishes the drill.
    if (how === "right") sound("right", ...(onNext ? [] : ["finished" as const]));
    else sound(onNext ? "next" : "finished");
    setState(how);
    onAnswer();
  };
  const check = () => {
    const n = readAmount(text, part.unit);
    setUnread(n === null);
    if (n === null) return;
    if (close(n, part)) answer("right");
    else {
      sound("notquite");
      setWrong({ n, count: (wrong?.count ?? 0) + 1 });
    }
  };

  const open = state === "open";
  useEffect(() => { if (!open) showResult(); }, [open]);
  const task = (
    <>
      {index ? null : <Prose lines={drill.intro} />}
      <div>
        <p className="mb-1 type-label text-muted-foreground">Calculation {index + 1} of {drill.parts.length}</p>
        <Ask text={part.ask} arrive={index > 0} />
      </div>
      {open && hint ? <Hint text={part.hint} focus /> : null}
      {open && !(hint && (wrong?.count ?? 0) < 2) ? (
        <div className="flex flex-wrap gap-2.5">
          {hint ? null : <Button variant="outline" size="sm" onClick={() => setHint(true)}>Hint</Button>}
          {wrong && wrong.count >= 2 ? <Button variant="ghost" size="sm" onClick={() => answer("shown")}>Show me</Button> : null}
        </div>
      ) : null}
    </>
  );
  return (
    <Sides drill={drill} task={task}>
      {open ? (
        <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); check(); }}>
          <label htmlFor="amount" className="type-row">Your answer</label>
          <div className="flex flex-wrap items-center gap-3">
            <input id="amount" className="field max-w-48 text-[1.375rem]" inputMode="decimal" autoComplete="off" aria-describedby="ask unit" aria-invalid={unread} value={text} onChange={(e) => { setText(e.target.value); setUnread(false); }} />
            <span id="unit" className="mr-3 text-[1.0625rem]">{part.unit}</span>
            <Button type="submit">Check</Button>
          </div>
          <div aria-live="polite" className="flex max-w-xl flex-col gap-4">
            {unread ? <p className="text-bad">Type a number, such as 1,650 or 3.1.</p> : null}
            {wrong && !unread ? <Verdict key={wrong.count} right={false} title="Not quite.">{wrong.n.toLocaleString("en-US")} is too {wrong.n > part.value ? "high" : "low"}. Try again.</Verdict> : null}
          </div>
        </form>
      ) : (
        <div className="flex animate-fade flex-col gap-4">
          <div aria-live="polite" className="flex flex-col gap-4">
            <Verdict right={state === "right" || undefined} title={state === "right" ? `Yes, ${text.trim()} is close enough.` : "This is how to get there."}>
              <span className="font-mono text-[0.9375rem]">{part.work}</span>
            </Verdict>
            <p className="prose-teach"><RichText text={part.then} /></p>
          </div>
          {onNext ? <div><Button autoFocus onClick={() => { if (seen()) onNext(); }}>Next calculation</Button></div> : null}
        </div>
      )}
      {children ?? <Steps drill={drill} at={index} />}
    </Sides>
  );
}
