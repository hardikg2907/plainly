import { CheckIcon, XIcon } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Marked, Option, Result } from "@/lesson/option";
import { seen, showResult } from "@/lesson/seen";
import { finishDrill } from "@/lib/store";
import { cn } from "@/lib/utils";
import { sound } from "@/sound/play";
import { useDraft } from "./draft";
import type { OfKind } from "./kinds";
import { Ask, DrillEnd, Prose, Sides } from "./parts";

type JobsDrill = Extract<OfKind<"choose">, { jobs: unknown[] }>;

/** The draft is the job on screen and then the chosen ways, such as "1:13". The place after the last job is the solution. */
function readPlace(saved: string, drill: JobsDrill) {
  const [, at = "0", ways = ""] = /^(\d):(\d*)$/.exec(saved) ?? [];
  const picks = [...ways].map(Number);
  // A draft from before a change of the drill must not open a job or a way that is gone.
  if (picks.length > drill.jobs.length || picks.some((p) => p >= drill.ways.length)) return { at: 0, picks: [] };
  return { at: Math.min(Number(at), picks.length), picks };
}

export default function Jobs({ drill }: { drill: JobsDrill }) {
  const [saved, save] = useDraft(drill.id, "0:");
  const { at, picks } = readPlace(saved, drill);
  // A heading takes the focus only after a move, so that a reload does not jump down the page.
  const [moved, setMoved] = useState(false);
  const put = (to: number, all: number[]) => save(`${to}:${all.join("")}`);
  const go = (to: number) => { setMoved(true); put(to, picks); };
  if (at === drill.jobs.length) return <Solution drill={drill} picks={picks} arrive={moved} onGo={go} onRestart={() => { sound("next"); setMoved(true); put(0, []); }} />;
  const pick = (way: number) => {
    const right = way === drill.jobs[at]!.ok, last = at === drill.jobs.length - 1;
    sound("choose", right ? "right" : "notquite", ...(last ? ["finished" as const] : []));
    put(at, [...picks, way]);
    if (last) finishDrill(drill.id);
  };
  return <Job key={at} drill={drill} at={at} picks={picks} arrive={moved} onPick={pick} onGo={go} />;
}

interface JobProps { drill: JobsDrill; at: number; picks: number[]; arrive: boolean; onPick: (way: number) => void; onGo: (to: number) => void }

function Job({ drill, at, picks, arrive, onPick, onGo }: JobProps) {
  const job = drill.jobs[at]!, pick = picks[at], open = pick === undefined;
  const [more, setMore] = useState(false);
  // Only an answer of this moment moves the page and the focus. A reload shows it quietly.
  const [fresh, setFresh] = useState(false);
  useEffect(() => { if (fresh) showResult(); }, [fresh]);
  const answer = (way: number) => { setFresh(true); onPick(way); };
  const next = () => { if (!seen()) return; sound("part"); onGo(at + 1); };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat || t.closest("input, textarea, [role=dialog]")) return;
    const n = Number(e.key);
    if (open && n >= 1 && n <= drill.ways.length) answer(n - 1);
    // A focused button or link handles Enter by itself.
    else if (!open && e.key === "Enter" && !t.closest("button, a, summary")) next();
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const reason = (way: number, label: string) => (
    <Marked key={way} right={way === job.ok} label={label} why={<RichText text={job.why[way]!} />}>{drill.ways[way]}</Marked>
  );
  const task = (
    <>
      {at ? null : <Prose lines={drill.intro} />}
      <div>
        <p className="mb-1 type-label text-muted-foreground">Job {at + 1} of {drill.jobs.length}</p>
        <Ask text={job.title} arrive={arrive} />
      </div>
      <Prose lines={job.facts} />
    </>
  );
  return (
    <Sides drill={drill} task={task}>
      <p id="way-ask" data-number-keys="" className="type-row"><RichText text={drill.ask} /></p>
      {open ? (
        <ul aria-labelledby="way-ask" className="flex flex-col gap-2.5">
          {drill.ways.map((way, i) => <li key={way}><Option n={i + 1} onClick={() => answer(i)}>{way}</Option></li>)}
        </ul>
      ) : null}
      <div aria-live="polite" className="flex flex-col gap-4">
        {open ? null : (
          <>
            <Result right={pick === job.ok} />
            {reason(pick, "You chose")}
            {pick === job.ok ? null : reason(job.ok, "The answer")}
          </>
        )}
      </div>
      {open ? null : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Button autoFocus={fresh} onClick={next}>{at < drill.jobs.length - 1 ? "Next job" : "See the solution"}</Button>
            <Button variant="ghost" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Hide" : "Show"} the other reasons</Button>
          </div>
          {more ? <div className="flex animate-fade flex-col gap-4">{drill.ways.map((_, i) => (i === pick || i === job.ok ? null : reason(i, "Not the answer")))}</div> : null}
        </>
      )}
      <Places drill={drill} at={at} picks={picks} onGo={onGo} />
    </Sides>
  );
}

const Mark = ({ right }: { right: boolean }) => (right
  ? <CheckIcon aria-hidden="true" className="mt-0.5 size-[1.125rem] shrink-0 text-good" strokeWidth={2.4} />
  : <XIcon aria-hidden="true" className="mt-0.5 size-[1.125rem] shrink-0 text-bad" strokeWidth={2.4} />);

const chose = (drill: JobsDrill, at: number, way: number) => `You chose “${drill.ways[way]}”, which is ${way === drill.jobs[at]!.ok ? "right" : "not right"}.`;

/** All jobs of the drill. One that is answered stays open to read. */
function Places({ drill, at, picks, onGo }: { drill: JobsDrill; at: number; picks: number[]; onGo: (to: number) => void }) {
  return (
    <ol aria-label="All jobs" className="type-label mt-auto divide-y border-t pt-1">
      {drill.jobs.map((job, i) => {
        const pick = picks[i];
        const said = pick !== undefined ? chose(drill, i, pick) : i === at ? "You are here" : i === picks.length ? "Not answered yet" : "Comes after this one";
        const reach = i !== at && i <= picks.length;
        const text = <><span className={cn("block font-medium", reach && "text-primary-ink underline underline-offset-4")}>{job.title}</span><span className="block text-muted-foreground">{said}</span></>;
        return (
          <li key={job.title} aria-current={i === at ? "step" : undefined} className="grid grid-cols-[1.375rem_minmax(0,1fr)] gap-x-2.5 py-2.5">
            <span className="font-semibold text-muted-foreground">{pick === undefined ? i + 1 : <Mark right={pick === job.ok} />}</span>
            {reach ? <button type="button" className="rounded text-left" onClick={() => onGo(i)}>{text}</button> : <span>{text}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Solution({ drill, picks, arrive, onGo, onRestart }: { drill: JobsDrill; picks: number[]; arrive: boolean; onGo: (to: number) => void; onRestart: () => void }) {
  // The end of a drill scrolls to itself, so it waits for a press. Then the reader has seen the table.
  const [finished, setFinished] = useState(false);
  return (
    <Sides drill={drill} task={<><Ask text="The solution" arrive={arrive} /><Prose lines={drill.closing} /></>}>
      <table className="type-label w-full text-left [&_td]:py-2.5 [&_td]:pl-3 [&_th]:py-2.5 [&_tr]:border-b [&_tr]:align-top">
        <thead>
          <tr className="text-muted-foreground"><th scope="col" className="font-semibold">Job</th><th scope="col" className="pl-3 font-semibold">Way</th><th scope="col" className="pl-3 font-semibold">In one sentence</th></tr>
        </thead>
        <tbody>
          {drill.jobs.map((job, i) => (
            <tr key={job.title}>
              <th scope="row" className="font-medium">
                <button type="button" className="rounded text-left text-primary-ink underline underline-offset-4" onClick={() => onGo(i)}>{job.title}</button>
                <span className="mt-1 flex gap-1.5 font-normal text-muted-foreground"><Mark right={picks[i] === job.ok} /><span><span className="sr-only">{chose(drill, i, picks[i]!)}</span><span aria-hidden="true">You: {drill.ways[picks[i]!]}</span></span></span>
              </th>
              <td className="font-semibold">{drill.ways[job.ok]}</td>
              <td><RichText text={job.gist} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-3">
        {finished ? null : <Button onClick={() => { sound("next"); setFinished(true); }}>Finish the drill</Button>}
        <Button variant="ghost" onClick={onRestart}>Start again</Button>
      </div>
      {finished ? <DrillEnd drill={drill} /> : null}
    </Sides>
  );
}
