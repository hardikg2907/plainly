import { useEffect, useRef, useState } from "react";
import { AnswerReview } from "@/components/answer-review";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { PractiseLinks } from "@/components/practise-links";
import { Button } from "@/components/ui/button";
import { questionOf } from "@/content/questions";
import { interviewPrompt } from "@/lib/ask";
import { sayDay } from "@/lib/dates";
import { finishCheck, get, useProgress } from "@/lib/store";
import { BeforeAfter } from "@/progress/before-after";
import { answersOf, dueIds, nextStep, score, waitingIds } from "@/progress/logic";
import { Over, SaveWarning } from "@/progress/parts";

const TITLE = "Check";
const upper = (s: string) => s[0]!.toUpperCase() + s.slice(1);

interface Result { got: number; counted: boolean; before: number; after: number }

function Outcome({ id, answer, result }: { id: string; answer: string; result: Result }) {
  const p = useProgress();
  const due = p.due[id]!.day;
  const { got, counted, before, after } = result;
  const of = questionOf(id).parts.length;
  return (
    <>
      <div className="prose-teach">
        {counted ? (
          <>
            <p className="mb-3 font-serif text-[30px] leading-tight">
              {after === before ? `Readiness stays at ${after}` : <>Readiness {before} <span aria-hidden="true">→</span><span className="sr-only">to</span> {after}</>}
              {after > before ? <span className="ml-3 font-sans text-[15px] font-semibold text-good">Up {after - before}</span> : null}
            </p>
            <p>
              {got >= of - 1 ? `That was a strong answer, so the question waits longer. It comes back ${sayDay(due)}.` : `The question comes back ${sayDay(due)}, while today’s reading is still fresh.`}
              {after < before ? " A score can go down after a harder day. The next answer can bring it back." : ""}
            </p>
          </>
        ) : <p>This was practice, so your readiness stays at {after}. The question still comes back {sayDay(due)}.</p>}
      </div>
      {counted ? <BeforeAfter answers={answersOf(p, id)} /> : null}
      <details>
        <summary className="w-fit font-medium">Practise this with AI</summary>
        <p className="mt-2 mb-3 text-muted-foreground">It opens a chat with the question and your answer filled in.</p>
        <PractiseLinks prompt={interviewPrompt(questionOf(id).text, answer)} />
      </details>
    </>
  );
}

/** One question: say or write, compare, result. `early` answers are practice and are never scored. */
function Round({ id, early, over, onLeave, leave }: { id: string; early: boolean; over: string; onLeave: () => void; leave: string | null }) {
  const [phase, setPhase] = useState<"write" | "review" | "done">("write");
  const [answer, setAnswer] = useState("");
  const [ticks, setTicks] = useState<number[]>([]);
  const [outline, setOutline] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const q = questionOf(id);

  useEffect(() => box.current?.focus({ preventScroll: true }), []);
  useEffect(() => { if (phase !== "write") document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }); }, [phase]);

  const move = (to: "review" | "done") => { setPhase(to); window.scrollTo(0, 0); };
  const compare = (none: boolean) => { setGaveUp(none); move("review"); };
  const save = () => {
    const old = get();
    finishCheck(id, ticks.length, q.parts.length, gaveUp ? "" : answer);
    const now = get();
    // The page reports what was saved, not what it expected.
    setResult({ got: ticks.length, counted: (now.marks[id]?.length ?? 0) > (old.marks[id]?.length ?? 0), before: score(old), after: score(now) });
    move("done");
  };

  if (result) {
    return (
      <Page title={TITLE} wide heading={<><Over>{q.text}</Over>You said {result.got} of {q.parts.length} parts.</>}>
        <Outcome id={id} answer={gaveUp ? "" : answer} result={result} />
        <SaveWarning />
        <div className="flex flex-wrap gap-3">
          {leave ? <Button onClick={onLeave}>{leave}</Button> : null}
          <Button asChild variant={leave ? "outline" : "default"}><Link to="/">Back to Today</Link></Button>
        </div>
      </Page>
    );
  }
  return (
    <Page title={TITLE} wide={phase === "review"} heading={<><Over>{over}</Over><span id="ask" className="block max-w-[26em] text-balance">{q.text}</span></>}>
      {phase === "write" ? (
        <div className="-mt-4 flex flex-col gap-5">
          <p id="how" className="prose-teach text-muted-foreground">
            {early ? "This is practice. It does not change your score, or the day the question comes back." : "Answer without help. Say it out loud, or write a few lines. Both are fine."}
          </p>
          <textarea ref={box} className="field min-h-32 resize-y" aria-labelledby="ask" aria-describedby="how" maxLength={4000} value={answer} onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) compare(false); }} />
          <div>
            <button type="button" aria-expanded={outline} aria-controls="outline" className="rounded-sm text-muted-foreground underline underline-offset-4 hover:text-foreground" onClick={() => setOutline(!outline)}>
              {outline ? "Hide the outline" : "Show the outline"}
            </button>
            <div id="outline">
              {outline ? (
                <ol aria-label="The parts of a strong answer" className="mt-2 flex animate-fade list-decimal flex-wrap gap-x-10 gap-y-1 pl-5 font-serif text-[18px]">
                  {q.parts.map((part) => <li key={part.name}>{part.name}</li>)}
                </ol>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => compare(false)}>Compare with a strong answer</Button>
            <Button variant="outline" onClick={() => compare(true)}>I don’t remember</Button>
          </div>
        </div>
      ) : (
        <>
          <AnswerReview parts={q.parts} answer={gaveUp ? "" : answer.trim() || "You answered without writing. Tick what you said."} ticks={ticks} onTicks={setTicks} />
          <div><Button onClick={save}>{early ? "Finish practice" : "Save my result"}</Button></div>
        </>
      )}
    </Page>
  );
}

function Nothing({ onPractise }: { onPractise: (id: string) => void }) {
  const p = useProgress();
  const waiting = waitingIds(p);
  if (!waiting.length) {
    const next = nextStep(p);
    return (
      <Page title={TITLE} heading="No questions are waiting yet" intro="A question comes here two days after you finish its lesson. You answer it again without help, and that answer moves your readiness.">
        <div><Button asChild>{next.kind === "lesson" ? <Link to={`/lesson/${next.lesson.id}`}>{next.half ? "Continue" : "Start"}: {next.lesson.title}</Link> : <Link to="/">Go to Today</Link>}</Button></div>
      </Page>
    );
  }
  return (
    <Page title={TITLE} heading="Nothing is due today" intro={`The next question comes back ${sayDay(p.due[waiting[0]!]!.day)}. Waiting is part of the plan: only an answer after a break shows what you remember.`}>
      <section aria-labelledby="early">
        <h2 id="early" className="font-semibold">Practise early</h2>
        <p className="mb-3 text-muted-foreground">It does not change your score, or the day a question comes back. It does count as a study day.</p>
        <ul className="divide-y border-y">
          {waiting.map((id) => (
            <li key={id} className="flex flex-col items-start gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <div>
                <p className="font-serif text-[19px] leading-snug">{questionOf(id).text}</p>
                <p className="mt-1 text-[14px] text-muted-foreground">{upper(`comes back ${sayDay(p.due[id]!.day)}`)}</p>
              </div>
              <Button variant="outline" size="sm" aria-label={`Practise: ${questionOf(id).text}`} onClick={() => onPractise(id)}>Practise</Button>
            </li>
          ))}
        </ul>
      </section>
      <p><Link to="/" className="underline underline-offset-4">Back to Today</Link></p>
    </Page>
  );
}

export default function Check() {
  // Fixed for this visit, because a finished question leaves the due list at once.
  const [queue] = useState(() => dueIds(get()));
  const [at, setAt] = useState(0);
  const [early, setEarly] = useState<string | null>(null);
  const top = () => window.scrollTo(0, 0);
  if (early) return <Round key={early} id={early} early over="Practice, not counted" leave="Practise another" onLeave={() => { setEarly(null); top(); }} />;
  const id = queue[at];
  if (!id) return <Nothing onPractise={(q) => { setEarly(q); top(); }} />;
  const left = queue.length - at - 1;
  return <Round key={id} id={id} early={false} over={queue.length === 1 ? "Due today" : `Due today, ${at + 1} of ${queue.length}`} leave={left ? `Next question (${left} left)` : null} onLeave={() => { setAt(at + 1); top(); }} />;
}
