import { type CSSProperties, useEffect, useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { showResult } from "@/lesson/seen";
import { finishDrill } from "@/lib/store";
import { cn } from "@/lib/utils";
import { sound } from "@/sound/play";
import type { OfKind } from "./kinds";
import { Ask, EndAfterReading, Hint, Prose, Sides, Verdict } from "./parts";

type LinesDrill = OfKind<"bug" | "log">;

const noteFor = (drill: LinesDrill, i: number) =>
  drill.notes[i] ??
  (drill.kind === "log" ? "Nothing went wrong on this line. Look at what it received from the lines before it."
    : drill.lines[i]!.trimStart().startsWith("#") ? "This is a comment. It explains the code, but it does not run."
      : "This line does its job. Compare it with the other lines.");

/** Both kinds ask for one line. A log also gets a fixed first column, so long lines wrap under their own text. */
export default function Lines({ drill }: { drill: LinesDrill }) {
  const [tried, setTried] = useState<number[]>([]);
  const [last, setLast] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [state, setState] = useState<"open" | "found" | "shown">("open");
  const open = state === "open";
  const log = drill.kind === "log";
  // On a phone, the lines fill the screen and the answer stands under them.
  useEffect(() => { if (last !== null || !open) showResult(); }, [last, open]);

  const finish = (how: "found" | "shown") => {
    if (how === "found") sound("choose", "right", "finished");
    else sound("finished");
    setState(how);
    finishDrill(drill.id);
  };
  const pick = (i: number) => {
    if (!open) return;
    setLast(i);
    if (drill.bad.includes(i)) finish("found");
    else {
      sound("choose", "notquite");
      if (!tried.includes(i)) setTried([...tried, i]);
    }
  };

  const task = (
    <>
      <Prose lines={drill.intro} />
      <Ask text={drill.ask} />
      {open && hint ? <Hint text={drill.hint} focus /> : null}
      {open ? (
        <div className="flex flex-wrap gap-2.5">
          {hint ? null : <Button variant="outline" size="sm" onClick={() => setHint(true)}>Hint</Button>}
          {tried.length >= 2 ? <Button variant="ghost" size="sm" onClick={() => finish("shown")}>Show me</Button> : null}
        </div>
      ) : null}
    </>
  );
  return (
    <Sides drill={drill} task={task}>
      <ol aria-label={log ? "Log" : "Code"} className="overflow-x-auto rounded-[0.625rem] border border-control-border bg-background py-2 font-mono text-[0.9375rem] leading-6">
        {drill.lines.map((line, i) => {
          const right = !open && drill.bad.includes(i);
          const wrong = tried.includes(i);
          const row = cn("grid w-full min-w-max grid-cols-[2rem_1.25rem_1fr] px-2 py-1.5 text-left", (log || drill.wrap) && "min-w-0", right ? "bg-good-soft" : wrong ? "bg-bad-soft" : null);
          const number = <span className="pr-2 text-right text-muted-foreground select-none">{i + 1}</span>;
          if (!line.trim()) return <li key={i} className={row}>{number}</li>;
          return (
            <li key={i}>
              <button type="button" aria-disabled={!open} className={cn(row, "focus-visible:-outline-offset-2", open ? !wrong && "hover:bg-accent" : "cursor-default")} onClick={() => pick(i)}>
                {number}
                <span className={cn("font-sans font-semibold", right ? "text-good" : "text-bad")}>
                  <span aria-hidden="true">{right ? "✓" : wrong ? "✕" : ""}</span>
                  <span className="sr-only">{right ? "The problem: " : wrong ? "Not the problem: " : ""}</span>
                </span>
                {log ? <LogText line={line} /> : drill.wrap ? <Wrapped line={line} /> : <span className={cn("pr-3 whitespace-pre", look(line))}>{line}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <div aria-live="polite" className="empty:-mb-5">
        {open && last === null ? null : (
          <div data-result="" className="flex scroll-mt-4 scroll-mb-6 flex-col gap-4">
            {state === "found" ? <Verdict right title={drill.bad.length > 1 ? `Yes. Lines ${drill.bad.map((b) => b + 1).join(" and ")} do not fit together.` : "Yes, it starts here."} /> : null}
            {state === "shown" ? <Verdict title={`The problem is in ${drill.bad.length > 1 ? "lines" : "line"} ${drill.bad.map((b) => b + 1).join(" and ")}.`} /> : null}
            {open && last !== null ? <Verdict key={last} right={false} title={`Not line ${last + 1}.`}><RichText text={noteFor(drill, last)} /></Verdict> : null}
            {open ? null : <Prose lines={drill.then} className="[&_p]:text-[1.0625rem]" />}
          </div>
        )}
      </div>
      {open ? null : <EndAfterReading drill={drill} />}
    </Sides>
  );
}

const look = (line: string) => line.trimStart().startsWith("#") && "text-muted-foreground";
/** The start of the line becomes free space at the left, so the rest of a long line stands under its own text. A phone has room for half of it. */
const Wrapped = ({ line }: { line: string }) => (
  <span className={cn("pr-3 pl-[calc(var(--in)*0.5ch)] [overflow-wrap:anywhere] sm:pl-[calc(var(--in)*1ch)]", look(line))} style={{ "--in": line.length - line.trimStart().length } as CSSProperties}>{line.trimStart()}</span>
);

/** "search     1  0.71  Refund policy": a name in the first 11 letters, then the text. */
function LogText({ line }: { line: string }) {
  const name = line.slice(0, 11).trim();
  const [, place, score, title] = /^(\d+)\s+(\d\.\d+)\s+(.*)$/.exec(line.slice(11)) ?? [];
  return (
    <span className="grid gap-x-1 pr-2 min-[900px]:pr-0 sm:grid-cols-[5.5rem_1fr]">
      <span className="text-muted-foreground">{name}</span>
      {place ? <span className="grid grid-cols-[1.5rem_3rem_1fr]"><span>{place}</span><span>{score}</span><span>{title}</span></span> : <span>{line.slice(11)}</span>}
    </span>
  );
}
