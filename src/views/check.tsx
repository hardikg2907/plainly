import { useEffect, useRef, useState } from "react";
import { AnswerReview } from "@/components/answer-review";
import { Cases } from "@/components/cases";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { CHECKS } from "@/content/checks";
import { questionOf } from "@/content/questions";
import { interviewPrompt } from "@/lib/ask";
import { dayKey, sayDay } from "@/lib/dates";
import { useAttempt } from "@/lib/draft";
import { plain } from "@/lib/markup";
import { counted, dropDraft, finishCheck, get, type Progress, practised, useProgress } from "@/lib/store";
import { BeforeAfter } from "@/progress/before-after";
import { answersOf, dueIds, nextStep, READY_IDS, score, waitingIds } from "@/progress/logic";
import { Over, SaveWarning } from "@/progress/parts";

const TITLE = "Check";
const upper = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** A finished attempt stays on screen for the rest of its day, so a reload shows the result again. */
const open = (p: Progress, key: string) => { const d = p.drafts[key]; return d !== undefined && (d.picks.length < 3 || d.day === dayKey()); };
/** Cases 4 to 6 and 7 to 9 take turns on return days. Practice uses the lesson's three. */
const setFor = (p: Progress, id: string, early: boolean) => (early ? 0 : 1 + (counted(p, id).length % 2));
/** Drops finished attempts, once the reader has seen them and moved on. */
const tidy = (keys: string[]) => keys.forEach((k) => { if (get().drafts[k]?.picks.length === 3) dropDraft(k); });

function Outcome({ id, early, right, before, text }: { id: string; early: boolean; right: number; before: number; text: string }) {
  const p = useProgress();
  const q = questionOf(id);
  const due = p.due[id]?.day;
  const after = score(p);
  return (
    <>
      <div className="prose-teach">
        {early ? <p>This was practice, so your readiness stays at {after}.{due ? ` The question still comes back ${sayDay(due)}.` : ""}</p> : (
          <>
            <p className="mb-3 font-serif text-[30px] leading-tight">
              {after === before ? `Readiness stays at ${after}` : <>Readiness {before} <span aria-hidden="true">→</span><span className="sr-only">to</span> {after}</>}
              {after > before ? <span className="ml-3 font-sans text-[15px] font-semibold text-good">Up {after - before}</span> : null}
            </p>
            <p>
              {right === 3 ? "All three right, so the question waits longer. " : ""}
              {due ? `It comes back ${sayDay(due)}${right === 3 ? "." : " with other cases."}` : ""}
              {after < before ? " The score counts your newest day, and the next one can bring it back." : ""}
            </p>
          </>
        )}
        <p className="mt-2 text-[14px] font-sans text-muted-foreground">✓ Saved in this browser.</p>
      </div>
      <AnswerReview parts={q.parts} answer={text} prompt={interviewPrompt(q.text, text, q.parts.map((x) => `${x.name}: ${plain(x.text)}`))} />
      {!early && answersOf(p, id).length > 1 ? (
        <section aria-label="Then and now">
          <h2 className="mb-3 font-serif text-[24px] font-medium">Then and now</h2>
          <BeforeAfter answers={answersOf(p, id)} />
        </section>
      ) : null}
    </>
  );
}

/** One question: say or write or skip, three cases, result. `early` rounds are practice and are never scored. */
function Round({ id, early, over, onLeave, leave }: { id: string; early: boolean; over: string; onLeave: () => void; leave: string | null }) {
  const key = `${early ? "e" : "c"}-${id}`;
  // Yesterday's finished attempt is not this one.
  useState(() => { if (get().drafts[key] && !open(get(), key)) dropDraft(key); });
  const [draft, change] = useAttempt(key, setFor(get(), id, early));
  const { stage, text, picks, at, set } = draft;
  const [outline, setOutline] = useState(false);
  const [before] = useState(() => score(get()));
  const box = useRef<HTMLTextAreaElement>(null);
  const q = questionOf(id);
  const cases = CHECKS[id]!.slice(3 * set, 3 * set + 3);
  const right = picks.filter((o, i) => o === cases[i]?.ok).length;

  useEffect(() => {
    if (stage === "write") box.current?.focus({ preventScroll: true });
    else {
      window.scrollTo(0, 0);
      if (stage === "done") document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    }
  }, [stage]);

  const pick = (option: number) => {
    const next = [...picks, option];
    change({ picks: next, day: dayKey() });
    if (next.length < cases.length) return;
    if (early) practised();
    else finishCheck(id, next.filter((o, i) => o === cases[i]!.ok).length, cases.length, text);
  };
  // The score as it was before this day's cases, also after a reload of the result.
  const earlier = () => {
    const p = get();
    return score({ ...p, marks: { ...p.marks, [id]: (p.marks[id] ?? []).filter((m) => !(m.kind === "cold" && m.day === draft.day)) } });
  };

  if (stage === "done") {
    return (
      <Page title={TITLE} wide heading={<><Over>{q.text}</Over>You got {right} of {cases.length} cases right.</>}>
        <Outcome id={id} early={early} right={right} before={early ? before : earlier()} text={text} />
        <SaveWarning />
        <div className="flex flex-wrap gap-3">
          {leave ? <Button onClick={onLeave}>{leave}</Button> : null}
          <Button asChild variant={leave ? "outline" : "default"}><Link to="/">Back to Today</Link></Button>
        </div>
      </Page>
    );
  }
  return (
    <Page title={TITLE} heading={<><Over>{over}</Over><span id="ask" className={stage === "cases" ? "block text-[17px] leading-snug text-muted-foreground" : "block max-w-[26em] text-balance"}>{q.text}</span></>}>
      {stage === "write" ? (
        <div className="-mt-4 flex flex-col gap-5">
          <p id="how" className="prose-teach text-muted-foreground">
            {early ? "This is practice. It does not change your score, or the day the question comes back." : "Say it out loud, or write a few lines, or skip this. Then three new cases count."}
          </p>
          <textarea ref={box} className="field min-h-32 resize-y" aria-labelledby="ask" aria-describedby="how" maxLength={4000} value={text} onChange={(e) => change({ text: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) change({ stage: "cases" }); }} />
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
          <div><Button onClick={() => change({ stage: "cases" })}>{text.trim() ? "Next: three cases" : "Skip to the three cases"}</Button></div>
        </div>
      ) : (
        <Cases cases={cases} picks={picks} at={at} onPick={pick} onNext={() => change(at + 1 < cases.length ? { at: at + 1 } : { stage: "done" })} last="See the result" />
      )}
      <SaveWarning />
    </Page>
  );
}

function Nothing({ onPractise }: { onPractise: (id: string) => void }) {
  const p = useProgress();
  const waiting = waitingIds(p);
  if (!waiting.length) {
    const next = nextStep(p);
    return (
      <Page title={TITLE} heading="No questions are waiting yet" intro="A question comes here two days after you finish its lesson. You answer three new cases about it, and they move your readiness.">
        <div><Button asChild>{next.kind === "lesson" ? <Link to={`/lesson/${next.lesson.id}`}>{next.half ? "Continue" : "Start"}: {next.lesson.title}</Link> : <Link to="/">Go to Today</Link>}</Button></div>
      </Page>
    );
  }
  return (
    <Page title={TITLE} heading="Nothing is due today" intro={`The next question comes back ${sayDay(p.due[waiting[0]!]!.day)}. Waiting is part of the plan: only an answer after a break shows what you remember.`}>
      <section aria-labelledby="early">
        <h2 id="early" className="font-semibold">Practise early</h2>
        <p className="mb-3 text-muted-foreground">It uses the cases from the lesson. It does not change your score, or the day a question comes back.</p>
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
  // Fixed for this visit, because a finished question leaves the due list at once. Unseen results come first.
  const [queue] = useState(() => [...new Set([...READY_IDS.filter((q) => open(get(), `c-${q}`)), ...dueIds(get())])]);
  const [at, setAt] = useState(0);
  const [early, setEarly] = useState(() => (queue.length ? null : (READY_IDS.find((q) => open(get(), `e-${q}`)) ?? null)));
  const top = () => window.scrollTo(0, 0);
  // A closed tab keeps a result. Going to another page puts it away.
  useEffect(() => () => { if (!location.hash.startsWith("#/check")) tidy(Object.keys(get().drafts).filter((k) => !k.startsWith("l-"))); }, []);
  if (early) return <Round key={early} id={early} early over="Practice, not counted" leave="Practise another" onLeave={() => { tidy([`e-${early}`]); setEarly(null); top(); }} />;
  const id = queue[at];
  if (!id) return <Nothing onPractise={(q) => { setEarly(q); top(); }} />;
  const left = queue.length - at - 1;
  return <Round key={id} id={id} early={false} over={queue.length === 1 ? "Due today" : `Due today, ${at + 1} of ${queue.length}`} leave={left ? `Next question (${left} left)` : null} onLeave={() => { tidy([`c-${id}`]); setAt(at + 1); top(); }} />;
}
