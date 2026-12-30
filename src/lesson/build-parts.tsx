import { CheckIcon, CircleCheckIcon } from "lucide-react";
import { type FormEvent, type RefObject, useEffect, useRef, useState } from "react";
import { BoxNotes } from "@/account/box-notes";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import type { BuildPart, BuildStep } from "@/content/types";
import { useDraft } from "@/drills/draft";
import { Editor } from "@/drills/editor";
import { passed, PythonFault, type Running, say } from "@/drills/python";
import { Hint, Prose, Verdict } from "@/drills/said";
import { keysOf } from "@/lib/keys";
import { isTouch } from "@/lib/media";
import { type Gaps, get, saveBuild, useSelect } from "@/lib/store";
import { sound } from "@/sound/play";
import type { Outcome } from "@/worker/client";
import { OwnComputer } from "./own-computer";
import type { BuildProps } from "./build-place";
import { CodeAbove, CodeLabel } from "./code-above";
import { GapCode, gapId } from "./gap-code";
import { assemble, fitting, functionsIn, gapsIn, isEmpty, namesAt, sameTexts, plainError, type Trouble, troubleOf } from "./gaps";
import { focusNext, Foot, MainButton, Screen } from "./screen";
import { seen, showResult } from "./seen";

interface Props extends BuildProps {
  parts: BuildPart[];
  python: Running;
  gaps: Gaps;
  save: (next: Gaps) => void;
  /** True after the reader did something here. A page that has just loaded keeps its focus. */
  moved: RefObject<boolean>;
}
/** The form that the main button sends. */
const FORM = "work";
const toTitle = () => document.getElementById("ask")?.focus({ preventScroll: true });

/** The task in small parts, one on each screen, and then the finished code. */
export function Parts(props: Props) {
  const { step, parts, bar, gaps, save, onBack, onNext, python, lesson } = props;
  const built = useSelect((p) => p.builds[lesson]?.[step.id] !== undefined);
  const [ran, setRan] = useState(false);
  const { at } = gaps, part = parts[at];
  const right = part !== undefined && sameTexts(gaps.typed[at], gaps.right[at]);
  const go = (to: number) => {
    sound(to === parts.length ? "part" : "next");
    setRan(false);
    save({ ...gaps, at: to });
  };
  const stuck = python.busy || python.status === "failed";
  const main = part
    ? right ? <MainButton onClick={() => { if (seen()) go(at + 1); }}>Continue</MainButton> : <MainButton type="submit" form={FORM} aria-disabled={stuck}>{python.busy ? "Checking" : "Check"}</MainButton>
    : ran || python.status === "failed" ? <MainButton onClick={() => { if (seen()) onNext(); }}>Continue</MainButton> : <MainButton type="submit" form={FORM} aria-disabled={stuck}>{python.busy ? "Running" : "Run it"}</MainButton>;
  const second = part ? !built : !ran;
  return (
    <Screen bar={bar} foot={
      <Foot onBack={at ? () => { sound("next"); setRan(false); save({ ...gaps, at: at - 1 }); } : onBack} two={second}>
        {main}
        {second ? <Button variant="ghost" size="lg" onClick={onNext}>{built ? "Continue without it" : "Skip for now"}</Button> : null}
      </Foot>
    }>
      {part ? <Part key={at} {...props} part={part} right={right} /> : <Finished {...props} ran={ran} onRan={() => setRan(true)} />}
    </Screen>
  );
}

type Said = { t: "right"; ours?: true } | { t: "shown" } | { t: "empty" } | { t: "wrong"; trouble: Trouble; texts: string[] };

function Part({ lesson, step, parts, part, right, gaps, save, python, moved }: Props & { part: BuildPart; right: boolean }) {
  const { at } = gaps, count = gapsIn(part.code), typed = gaps.typed[at];
  const texts = Array.from({ length: count }, (_, i) => typed?.[i] ?? "");
  const [said, setSaid] = useState<Said | null>(null);
  const [hint, setHint] = useState(false);
  const [tried, setTried] = useState(false);
  const here = useRef(true), wrote = useRef(false);
  const field = (i: number) => document.getElementById(gapId(i));
  /** The button that had the focus is gone. On a phone a focused gap would open the keyboard over the hint. */
  const toTask = () => (isTouch() ? toTitle() : field(0)?.focus({ preventScroll: true }));

  useEffect(() => {
    here.current = true;
    // The press that opened this part can still be down, and it must not check anything.
    showResult();
    // On a phone the keyboard would cover the question before anybody has read it.
    if (!right && !isTouch()) field(0)?.focus({ preventScroll: true });
    else if (moved.current) toTitle();
    return () => { here.current = false; };
  }, []);
  useEffect(() => {
    if (!said) return;
    showResult();
    if (said.t === "right" || said.t === "shown") focusNext();
    else if (said.t === "empty") field(texts.findIndex(isEmpty))?.focus({ preventScroll: true });
    else if (!isTouch()) field(0)?.focus({ preventScroll: true });
  }, [said]);

  const withTexts = (all: string[][], next: string[]) => Array.from({ length: Math.max(all.length, at + 1) }, (_, i) => (i === at ? next : (all[i] ?? [])));
  const type = (i: number, text: string) => {
    wrote.current = true;
    save({ ...gaps, typed: withTexts(gaps.typed, texts.map((t, n) => (n === i ? text : t))) });
    if (said?.t !== "wrong") setSaid(null);
  };
  /** Keeps answers that fit. `before` is the code of the earlier parts that they were checked with. */
  const keep = (next: string[], before: string[][], shown: boolean) => {
    // The reader can move on while Python works, so the newest state counts.
    const now = fitting(parts, get().gaps[lesson]?.[step.id]);
    const done = [...before, next, ...now.right.slice(at + 1)];
    const help = now.shown.filter((i) => i !== at).concat(shown ? at : []);
    save({ ...now, typed: [...done, ...now.typed.slice(done.length)], right: done, shown: help });
    if (done.length === parts.length) saveBuild(lesson, step.id, help.length ? "shown" : "passed");
  };

  const check = async (e: FormEvent) => {
    e.preventDefault();
    // A new answer is never the press that opened this part or brought the last result.
    if (!seen() && !wrote.current) return;
    wrote.current = false;
    if (right) return focusNext();
    if (python.busy || python.status === "failed") return;
    const empty = texts.findIndex(isEmpty), from = texts.findIndex((_, i) => document.activeElement === field(i));
    if (empty >= 0) {
      // Enter in a full gap goes on to the empty one.
      if (from >= 0 && !isEmpty(texts[from])) field(empty)?.focus();
      else setSaid({ t: "empty" });
      return;
    }
    const some = parts.slice(0, at + 1), mine = gaps.right.slice(0, at), ours = parts.slice(0, at).map((p) => p.fill);
    let before = mine;
    let result = await python.ask(assemble(some, [...mine, texts]), part.tests);
    // An answer can pass the tests of its own part and still break this one. That is no mistake in this gap.
    if (result && !passed(result) && mine.some((m, i) => !sameTexts(m, ours[i]))) {
      const again = await python.ask(assemble(some, [...ours, texts]), part.tests);
      if (again && passed(again)) { result = again; before = ours; }
    }
    if (!result) return;
    const good = passed(result);
    if (good) keep(texts, before, false);
    // The reader can go back while Python works, and then nothing on that screen may move or sound.
    if (!here.current) return;
    setTried(true);
    if (result !== "crashed") sound(good ? "right" : "notquite");
    setSaid(good ? { t: "right", ...(before === ours && at ? { ours: true as const } : {}) } : { t: "wrong", texts, trouble: troubleOf(result, part, [...new Set(texts.flatMap((_, i) => namesAt(part.code, i)))], functionsIn(`${step.given ?? ""}\n${assemble(parts.slice(0, at), ours)}\n${part.code.split(/^def /m)[0]}`)) });
  };
  const show = () => { keep(part.fill, gaps.right.slice(0, at), true); sound("next"); setSaid({ t: "shown" }); };

  const shown = right && gaps.shown.includes(at), wrong = said?.t === "wrong" && sameTexts(said.texts, texts);
  const waits = python.busy && python.status === "starting";
  return (
    <main className="lesson-page lesson-build lesson-gaps">
      <section aria-label="The task" className="lesson-build-task">
        <div className="flex flex-col gap-3">
          <p className="type-label font-medium text-muted-foreground">Part {at + 1} of {parts.length}</p>
          <h2 tabIndex={-1} id="ask" className="lesson-ask">{part.title}</h2>
          <PythonFault status={python.status} fault={python.fault} onRetry={python.retry} />
          <div id="say"><Prose lines={[part.say]} className="[&_p]:text-[1.125rem]" /></div>
        </div>
        <div className="gaps-more flex flex-col gap-5">
          {part.python?.length ? (
            <section aria-labelledby="means">
              <h3 id="means" className="type-label mb-2 font-semibold text-muted-foreground">What the Python means</h3>
              <dl className="flex flex-col gap-3">
                {part.python.map((x) => (
                  <div key={x.code} className="border-l-2 pl-3">
                    <dt className="overflow-x-auto font-mono text-sm whitespace-pre">{x.code}</dt>
                    <dd className="type-body text-pretty text-muted-foreground"><RichText text={x.means} /></dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          {at ? null : <Button variant="ghost" size="sm" className="-ml-3 w-fit whitespace-normal" onClick={() => save({ ...gaps, alone: true })}>I know Python: write it all myself</Button>}
        </div>
      </section>
      <section aria-label="Your work" className="lesson-build-work">
        <div className="code-stack">
          <CodeAbove given={step.given} parts={parts.slice(0, at)} fills={gaps.right} />
          <form id={FORM} noValidate onSubmit={check} className="code-now">
            {at || step.given ? <CodeLabel now>Part {at + 1}: {count > 1 ? "fill the gaps" : "fill the gap"}</CodeLabel> : null}
            <GapCode code={part.code} texts={texts} onType={type} locked={python.busy} wrong={wrong} about="say said" />
          </form>
        </div>
        <div className={right ? "hidden" : "flex flex-col gap-2.5"}>
          {hint ? <Hint text={part.hint} /> : null}
          <div className="flex min-h-9 flex-wrap gap-2.5">
            {hint ? null : <Button id="hint" variant="outline" size="sm" onClick={() => { setHint(true); toTask(); }}>Show a hint</Button>}
            {tried ? <Button variant="ghost" size="sm" onClick={show}>Show me</Button> : null}
          </div>
        </div>
        <div id="said" aria-live="polite" className="gaps-result">
          {waits ? <p className="text-muted-foreground">Python is still starting. It checks your answer as soon as it is ready.</p>
            : right ? <div data-result="" className="scroll-mb-6"><Right part={part} texts={texts} shown={shown} ours={said?.t === "right" && said.ours} /></div>
              : said?.t === "empty" ? <p data-result="" className="font-medium text-bad">{count > 1 ? "Fill every gap first." : "Fill the gap first."}</p>
                : said?.t === "wrong" ? (
                  <div data-result="" className="scroll-mb-6">
                    <Verdict right={false} title="Not quite.">
                      <RichText text={said.trouble.say} />
                      {said.trouble.python ? <span className="type-label mt-1.5 block wrap-anywhere text-muted-foreground">Python says: <span className="font-mono">{said.trouble.python}</span></span> : null}
                    </Verdict>
                  </div>
                ) : null}
        </div>
      </section>
    </main>
  );
}

function Right({ part, texts, shown, ours }: { part: BuildPart; texts: string[]; shown: boolean; ours?: boolean }) {
  if (shown) return <Verdict title={texts.length > 1 ? "These fit into the gaps." : "This fits into the gap."}><p><RichText text={texts.map((t) => `\`${t}\``).join(" and ")} /></p><p className="mt-1"><RichText text={part.hint} /></p></Verdict>;
  return (
    <Verdict right title="Yes, that is right.">
      {ours ? <p className="mb-1.5">One of your earlier answers does not work together with this part. We put our own answers there.</p> : null}
      <ul className="flex flex-col gap-1.5">
        {part.tests.map((t) => (
          <li key={t.call} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-1.5">
            <CheckIcon aria-hidden="true" strokeWidth={2.6} className="mt-1 size-4 text-good" />
            <span>{t.why}: <span className="wrap-anywhere"><code className="font-mono text-sm">{t.call}</code> gives {t.near === undefined ? null : "about "}<code className="font-mono text-sm">{t.want}</code></span></span>
          </li>
        ))}
      </ul>
    </Verdict>
  );
}

const wholeCode = (step: BuildStep, parts: BuildPart[], gaps: Gaps) => assemble(parts, gaps.right) + (step.play ? `\n${step.play}\n` : "");

/** The last line calls the code, so another call takes its place. */
const withLastLine = (code: string, line: string) => { const lines = code.trimEnd().split("\n"); return `${[...(lines.at(-1)!.startsWith("print(") ? lines.slice(0, -1) : lines), line].join("\n")}\n`; };

/** The code from the answers of the reader. They can run it and change it. */
function Finished({ lesson, step, parts, gaps, save, python, moved, ran, onRan }: Props & { ran: boolean; onRan: () => void }) {
  const first = wholeCode(step, parts, gaps);
  const [code, setCode] = useDraft(`${lesson}.${step.id}.done`, first, true);
  const [typing, setTyping] = useState(false);
  const [out, setOut] = useState<Outcome | null>(null);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    showResult();
    if (moved.current) toTitle();
    return () => { here.current = false; };
  }, []);
  useEffect(() => { if (out) { showResult(); if (!typing) focusNext(); } }, [out]);
  const run = async (now = code) => {
    if (!seen()) return;
    const result = await python.ask(now, []);
    if (!result || !here.current) return;
    // The closing words speak about what came out, so they wait for a run without a mistake.
    if (typeof result === "object" && !result.error && result.printed) onRan();
    setOut(result);
  };
  const change = (line: string) => { const next = withLastLine(code, line); setCode(next); void run(next); };
  const helped = gaps.shown.length === parts.length;
  return (
    <main className="lesson-page lesson-build">
      <section aria-label="The task" className="lesson-build-task">
        <p className="flex items-center gap-2 font-semibold text-good"><CircleCheckIcon aria-hidden="true" className="size-5 shrink-0" />{helped ? "All parts are in place." : "You built this."}</p>
        <h2 tabIndex={-1} id="ask" className="lesson-ask">{step.title}</h2>
        <PythonFault status={python.status} fault={python.fault} onRetry={python.retry} />
        <Prose className="[&_p]:text-[1.125rem]" lines={[helped ? "This is the whole code." : "This is the whole code, with your answers in it.", ...(step.play ? [`${step.play.includes("\n") ? "The last lines use" : "The last line uses"} it. Press “Run it” to see what comes out.${step.tries ? "" : " You can also change the code and run it again."}`] : [])]} />
        {step.tries ? (
          <div>
            <p className="text-[1.0625rem] leading-normal text-pretty"><RichText text={step.tries.say} /></p>
            <ul className="mt-2 flex flex-col items-start gap-1.5">
              {step.tries.lines.map((t) => <li key={t.name}><Button variant="outline" size="sm" aria-disabled={python.busy} className="h-auto min-h-9 py-1.5 text-left whitespace-normal" onClick={() => change(t.code)}>{t.name}</Button></li>)}
            </ul>
          </div>
        ) : null}
        <Button variant="ghost" size="sm" className="-ml-3 w-fit" onClick={() => save({ ...gaps, alone: true })}>Write it all without help</Button>
      </section>
      <section aria-label="Your work" className="lesson-build-work">
        <form id={FORM} onSubmit={(e) => { e.preventDefault(); void run(); }} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}>
          <div className="code-stack">
            <CodeAbove given={step.given} />
            <Editor value={code} badLine={null} onRun={() => void run()} onChange={setCode} run={keysOf("Enter")} runs="runs the code" label={step.given ? "Your code: you can change it" : undefined} />
          </div>
        </form>
        <BoxNotes name={`work.${lesson}.${step.id}.done`} start={first} />
        <div className="flex min-h-9 flex-wrap items-center gap-2.5">
          {ran ? <Button variant="outline" size="sm" aria-disabled={python.busy} onClick={() => void run()}>Run it again</Button> : null}
          {code === first ? null : <Button variant="ghost" size="sm" onClick={() => { setCode(first); focusNext(); }}>Put the first code back</Button>}
          {python.busy && python.status === "starting" ? <p role="status" className="type-label text-muted-foreground">Python is still starting. Your code runs as soon as it is ready.</p> : null}
        </div>
        <div aria-live="polite">{out ? <div data-result="" className="scroll-mt-4 scroll-mb-6"><Output out={out} miss={step.tries?.miss} /></div> : null}</div>
        {ran ? <Prose lines={step.then} className="animate-fade [&_p]:text-[1.125rem]" /> : null}
        {ran && step.own ? <OwnComputer own={step.own} /> : null}
      </section>
    </main>
  );
}

function Output({ out, miss }: { out: Outcome; miss?: string }) {
  if (out === "slow") return <Verdict right={false} title="We stopped your code after 5 seconds.">Look for a loop that never ends. Your code is still here.</Verdict>;
  if (out === "crashed") return <Verdict right={false} title="Python stopped working.">We started it again. Your code is still here.</Verdict>;
  return (
    <div className="flex flex-col gap-3">
      {out.printed ? <div><p className="type-label mb-1 font-semibold text-muted-foreground">What came out</p><pre className="max-h-60 overflow-auto rounded-[0.625rem] border bg-background px-4 py-3 font-mono text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{out.printed.trimEnd()}</pre></div> : null}
      {out.error ? <Verdict right={false} title="Your code stopped with a mistake."><RichText text={miss && out.error.text.startsWith("KeyError") ? miss : plainError(out.error.text)} /><span className="type-label mt-1.5 block wrap-anywhere text-muted-foreground">Python says: <span className="font-mono">{say(out.error)}</span></span></Verdict> : out.printed ? null : <p>Your code ran, and it printed nothing. <code className="font-mono text-sm">print(…)</code> shows a value.</p>}
    </div>
  );
}
