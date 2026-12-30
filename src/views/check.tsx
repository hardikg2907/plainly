import { BrainIcon, ListIcon, RotateCcwIcon } from "lucide-react";
import { type ReactNode, use, useEffect, useRef, useState } from "react";
import { BoxNotes } from "@/account/box-notes";
import { AnswerReview } from "@/components/answer-review";
import { Cases } from "@/components/cases";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { loadChecks } from "@/content/load-checks";
import { loadQuestion } from "@/content/load-question";
import { questionOf } from "@/content/lines";
import { interviewPrompt } from "@/lib/ask";
import { backOn, dayKey, sayDay } from "@/lib/dates";
import { useAttempt } from "@/lib/draft";
import { plain } from "@/lib/markup";
import { path } from "@/lib/router";
import { counted, dropDraft, finishCheck, get, type Progress, practised, useProgress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { BeforeAfter } from "@/progress/before-after";
import { answersOf, dueIds, nextStep, READY_IDS, remembered, waitingIds } from "@/progress/logic";
import { Over, SaveWarning } from "@/progress/parts";
import { answered, sound } from "@/sound/play";
import { useStudyMoment, useWarmMoment } from "@/streak/use-moment";

const TITLE = "Check";
const BACK = { to: "/course", name: "Course" };
const upper = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** A finished attempt stays on screen for the rest of its day, so a reload shows the result again. */
const open = (p: Progress, key: string) => { const d = p.drafts[key]; return d !== undefined && (d.picks.length < 3 || d.day === dayKey()); };
/** Cases 4 to 6 and 7 to 9 take turns on return days. Practice uses the lesson's three. */
const setFor = (p: Progress, id: string, early: boolean) => (early ? 0 : 1 + (counted(p, id).length % 2));
/** Drops finished attempts, once the reader has seen them and moved on. */
const tidy = (keys: string[]) => keys.forEach((k) => { if (get().drafts[k]?.picks.length === 3) dropDraft(k); });

/** Results not seen yet come first, then what is due. */
const queueOf = (p: Progress) => [...new Set([...READY_IDS.filter((q) => open(p, `c-${q}`)), ...dueIds(p)])];
const earlyOf = (p: Progress) => READY_IDS.find((q) => open(p, `e-${q}`)) ?? null;
/** The questions whose cases this visit shows first. */
const wanted = (queue: string[], early: string | null) => (queue.length ? queue : early ? [early] : []);

const loadCard = (id: string) => [loadChecks(id), loadQuestion(id)] as const;

/** Loads everything that the first render needs, so the router can wait for it. */
export async function prepare() {
  const p = get(), queue = queueOf(p);
  await Promise.all(wanted(queue, earlyOf(p)).flatMap(loadCard));
}

/** What the result means, the ways on, and then the words. The moment of the study day stands next to the first two. */
function Outcome({ id, early, right, before, text, buttons }: { id: string; early: boolean; right: number; before: number; text: string; buttons: ReactNode }) {
  const p = useProgress();
  const moment = useStudyMoment();
  const q = use(loadQuestion(id))!;
  const due = p.due[id]?.day;
  const after = remembered(p), counts = right === 3;
  const result = early ? (
    <p className="type-teach">This was practice, so your counts stay the same.{due ? ` ${backOn(due)}` : ""}</p>
  ) : (
    <div className="flex flex-col gap-3">
      <p className="flex items-start gap-3 text-[1.125rem] leading-normal">
        <BrainIcon aria-hidden="true" className={cn("mt-[0.1875rem] size-[1.375rem] shrink-0", counts ? "text-primary-ink" : "text-muted-foreground")} />
        <span>
          <b className="font-semibold">{counts ? "This question counts as remembered." : after < before ? "This question does not count as remembered any more." : "This question does not count as remembered yet."}</b>{" "}
          {counts ? null : "It counts when you get all three right on a day when it comes back. "}
          <span className="whitespace-nowrap">Remembered: {after === before ? after : <>{before} <span aria-hidden="true">→</span><span className="sr-only">to</span> {after}</>}.</span>
        </span>
      </p>
      {due ? <p className="flex items-start gap-3 text-[1.125rem] leading-normal"><RotateCcwIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.375rem] shrink-0 text-muted-foreground" /><span>{counts ? "It waits longer now. " : ""}{backOn(due)}</span></p> : null}
    </div>
  );
  return (
    <>
      {moment ? (
        <div className="grid items-center gap-8 min-[900px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="flex flex-col gap-6">{result}{buttons}</div>
          <div className="moment-panel max-[899px]:order-first">{moment}</div>
        </div>
      ) : result}
      <AnswerReview parts={q.parts} answer={text} prompt={interviewPrompt(q.text, text, q.parts.map((x) => `${x.name}: ${plain(x.text)}`))} />
      {!early && answersOf(p, id).length > 1 ? (
        <section aria-label="Then and now">
          <h2 className="type-section mb-3">Then and now</h2>
          <BeforeAfter answers={answersOf(p, id)} />
        </section>
      ) : null}
      <SaveWarning />
      {moment ? null : buttons}
    </>
  );
}

/** Leaves the question for another time. The words and the answered cases stay, and nothing counts. */
const Later = () => <Button asChild variant="ghost" size="lg" data-tip="The question stays here, and your results do not change"><Link to="/course">Later</Link></Button>;

/** One question: say or write or skip, three cases, result. `early` rounds are practice and are never scored. */
function Round({ id, early, over, onLeave, leave }: { id: string; early: boolean; over: string; onLeave: () => void; leave: string | null }) {
  const key = `${early ? "e" : "c"}-${id}`;
  // Yesterday's finished attempt is not this one.
  useState(() => { if (get().drafts[key] && !open(get(), key)) dropDraft(key); });
  const [draft, change] = useAttempt(key, setFor(get(), id, early));
  const { stage, text, picks, at, set } = draft;
  const [outline, setOutline] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const q = use(loadQuestion(id))!;
  const cases = use(loadChecks(id)).slice(3 * set, 3 * set + 3);
  const right = picks.filter((o, i) => o === cases[i]?.ok).length;

  useEffect(() => {
    if (stage === "write") box.current?.focus({ preventScroll: true });
    else {
      window.scrollTo(0, 0);
      if (stage === "done") document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    }
  }, [stage]);

  useWarmMoment(stage === "cases" && at === cases.length - 1);

  const pick = (option: number) => {
    const next = [...picks, option];
    answered(option === cases[at]!.ok);
    change({ picks: next, day: dayKey() });
    if (next.length < cases.length) return;
    if (early) practised();
    else finishCheck(id, next.filter((o, i) => o === cases[i]!.ok).length, cases.length, text);
  };
  const toCases = () => { sound("next"); change({ stage: "cases" }); };
  const nextCase = () => {
    const last = at + 1 === cases.length;
    sound(last ? "finished" : "next");
    change(last ? { stage: "done" } : { at: at + 1 });
  };
  // The count as it was before this day's cases, also after a reload of the result.
  const earlier = () => {
    const p = get();
    return remembered({ ...p, marks: { ...p.marks, [id]: (p.marks[id] ?? []).filter((m) => !(m.kind === "cold" && m.day === draft.day)) } });
  };

  if (stage === "done") {
    return (
      <Page title={TITLE} back={BACK} wide heading={<><Over>{q.text}</Over>You got {right}{"\u00a0"}of{"\u00a0"}{cases.length} cases right.</>}>
        <Outcome id={id} early={early} right={right} before={earlier()} text={text} buttons={
          <div className="flex flex-wrap gap-3">
            {leave ? <Button onClick={onLeave}>{leave}</Button> : null}
            <Button asChild variant={leave ? "outline" : "default"}><Link to="/course">Back to the course</Link></Button>
          </div>
        } />
      </Page>
    );
  }
  return (
    <Page title={TITLE} back={BACK} heading={<><Over>{over}</Over><span id="ask" className={stage === "cases" ? "block text-[1.0625rem] leading-snug font-medium tracking-normal text-muted-foreground" : "block text-pretty"}>{q.text}</span></>}>
      {stage === "write" ? (
        <div className="flex flex-col gap-5">
          <div>
            <label htmlFor="mine" className="type-label mb-2 block font-semibold">Your answer</label>
            <textarea id="mine" ref={box} className="field min-h-40" aria-describedby="how" placeholder="Write a few lines here, or say your answer out loud. Both are fine, and this part has no score." maxLength={4000} value={text} onChange={(e) => change({ text: e.target.value })}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) toCases(); }} />
            <BoxNotes name={`draft.${key}`} />
            <p id="how" className="type-label mt-2 text-muted-foreground">
              {early ? "This is practice. It does not change your counts, or the day when the question comes back." : "Then come three new cases. When all three are right, the question counts as remembered."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={toCases}>Go to the three cases</Button>
            <Button variant="ghost" size="lg" aria-expanded={outline} aria-controls="outline" onClick={() => setOutline(!outline)}><ListIcon />{outline ? "Hide the points" : "Show the points to cover"}</Button>
            <Later />
          </div>
          <div id="outline">
            {outline ? (
              <ol aria-label="The parts of a strong answer" className="animate-fade divide-y border-y">
                {q.parts.map((part, i) => <li key={part.name} className="flex gap-4 py-3 text-[1.0625rem] font-medium"><span aria-hidden="true" className="w-4 text-muted-foreground">{i + 1}</span>{part.name}</li>)}
              </ol>
            ) : null}
          </div>
        </div>
      ) : (
        <Cases cases={cases} picks={picks} at={at} onPick={pick} onNext={nextCase} button={at + 1 < cases.length ? "Next case" : "See the result"} />
      )}
      {stage === "cases" && picks.length === at ? <div className="-ml-5"><Later /></div> : null}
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
      <Page title={TITLE} back={BACK} heading="No questions are waiting yet" intro="A question comes here two days after you finish its lesson. You answer three other cases about it. When all three are right, the question counts as remembered.">
        <div><Button asChild>{next.kind === "lesson" ? <Link to={`/lesson/${next.lesson.id}`}>{next.half ? "Continue" : "Start"}: {next.lesson.title}</Link> : <Link to="/course">Go to the course</Link>}</Button></div>
      </Page>
    );
  }
  return (
    <Page title={TITLE} back={BACK} heading="Nothing is due today" intro={`The next question comes back ${sayDay(p.due[waiting[0]!]!.day)}. Waiting is part of the plan: only an answer after a break shows what you remember.`}>
      <section aria-labelledby="early">
        <h2 id="early" className="type-section">Practise early</h2>
        <p className="mb-3 text-muted-foreground">It uses the cases from the lesson. It does not change your counts, or the day when a question comes back.</p>
        <ul className="divide-y rounded-[0.625rem] border px-4">
          {waiting.map((id) => (
            <li key={id} className="flex flex-col items-start gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <div>
                <p className="type-row">{questionOf(id).text}</p>
                <p className="type-label mt-1 text-muted-foreground">{upper(`comes back ${sayDay(p.due[id]!.day)}`)}</p>
              </div>
              <Button variant="outline" size="sm" aria-label={`Practise: ${questionOf(id).text}`} onPointerEnter={() => loadCard(id)} onFocus={() => loadCard(id)} onClick={() => onPractise(id)}>Practise</Button>
            </li>
          ))}
        </ul>
      </section>
      <div><Button asChild variant="outline"><Link to="/course">Back to the course</Link></Button></div>
    </Page>
  );
}

export default function Check() {
  // Fixed for this visit, because a finished question leaves the due list at once.
  const [queue] = useState(() => queueOf(get()));
  const [at, setAt] = useState(0);
  const [early, setEarly] = useState(() => (queue.length ? null : earlyOf(get())));
  // Also here, because the router prepares a page only once in a visit, and more can be due since then.
  const sets = wanted(queue, early).flatMap<Promise<unknown>>(loadCard);
  for (const set of sets) use(set);
  const top = () => window.scrollTo(0, 0);
  // The list stays until the cases are here, so nothing jumps. After a failed load, the next page shows the error.
  const practise = (q: string) => { const start = () => { setEarly(q); top(); }; void Promise.all(loadCard(q)).then(start, start); };
  // A closed tab keeps a result. Going to another page puts it away.
  useEffect(() => () => { if (path() !== "/check") tidy(Object.keys(get().drafts).filter((k) => !k.startsWith("l-"))); }, []);
  if (early) return <Round key={early} id={early} early over="Practice, not counted" leave="Practise another" onLeave={() => { sound("next"); tidy([`e-${early}`]); setEarly(null); top(); }} />;
  const id = queue[at];
  if (!id) return <Nothing onPractise={practise} />;
  const left = queue.length - at - 1;
  return <Round key={id} id={id} early={false} over={queue.length === 1 ? "Due today" : `Due today, ${at + 1} of ${queue.length}`} leave={left ? `Next question (${left} left)` : null} onLeave={() => { sound("next"); tidy([`c-${id}`]); setAt(at + 1); top(); }} />;
}
