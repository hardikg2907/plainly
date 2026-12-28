import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Lesson } from "@/content/types";
import { whenIdle } from "@/lib/idle";
import { get, saveDraft, saveStep, useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { answered, sound } from "@/sound/play";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/link";
import { cn } from "@/lib/utils";
import { LessonBar } from "./bar";
import { BuildPlace } from "./build-place";
import { End } from "./end";
import { loadChoose } from "./load";
import { type Answer, isAsk, isRight, lastShow, mixed, needsPicture, optionOrder, panelAt, pipeAt } from "./logic";
import { useOver } from "./use-over";
import { Look, Picture } from "./picture";
import { endsPart, type LessonPart, openCases } from "./parts";
import { indexOf, nameAt, placeIn, restAt } from "./place";
import { Rest } from "./rest";
import { focusNext, Foot, isTyping, MainButton, onControl, pressNext, Screen } from "./screen";
import { seen, showResult } from "./seen";
import { ShowText } from "./show";
import { settle } from "./stage";
import { Start } from "./start";
import { LETTERS, NUMBER_FIELD, NUMBER_FORM, StepText } from "./step";

/** Where the reader is. `still` shows the picture at its end, for a reader who goes back or comes back. */
interface Place { index: number; beat: number; replay: number; still: boolean }

/** The furthest place that is saved. A lesson can have fewer thoughts now than on the day when it was saved. */
function savedPlace(lesson: Lesson): Place {
  const was = get().lessons[lesson.id], index = indexOf(lesson, was?.step), step = lesson.steps[index - 1];
  const beat = step?.kind === "show" ? Math.min(was?.beat ?? 0, step.beats.length - 1) : 0;
  return { index, beat, replay: 0, still: beat > 0 };
}

/** `index` 0 is the first screen, 1 to N are the steps, and N + 1 is the ending. */
export function Player({ lesson }: { lesson: Lesson }) {
  const last = lesson.steps.length + 1;
  const [place, setPlace] = useState<Place>(() => savedPlace(lesson));
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [picks, setPicks] = useState<string[]>([]);
  /** How often the reader sent an order that is not complete. */
  const [early, setEarly] = useState(0);
  const [hint, setHint] = useState(false);
  const moved = useRef(false);
  const page = useRef<HTMLElement>(null);
  useTitle(lesson.title);
  const first = useSelect((p) => (p.lessons[lesson.id]?.done ? 1 : 0));

  // The saved step is the furthest one, so going back never loses it.
  const saved = useSelect((p) => indexOf(lesson, p.lessons[lesson.id]?.step));

  const gaps = useSelect((p) => p.gaps);

  const { index, beat, replay, still } = place;
  const step = lesson.steps[index - 1];
  const show = step?.kind === "show" ? step : null;
  const question = isAsk(step) ? step : null;
  const order = question ? optionOrder(lesson, index - 1) : [];
  const answer = question ? answers[index] : undefined;
  const taught = lastShow(lesson, index - 1);
  const source = question ? lesson.steps[taught] : undefined;
  const pictured = question ? needsPicture(lesson, index - 1) : false;
  const over = useOver();

  /** `at` is the beat where it opens. Going back opens the last one. */
  const go = (to: number, back = false, at?: number) => {
    const target = lesson.steps[to - 1];
    moved.current = true;
    if (!back) sound(index >= saved && endsPart(lesson, index) ? "part" : "next");
    // At the place to stop, the idea is done. A reader who comes back later goes on after it.
    const reached = to === restAt(lesson) ? to + 1 : to;
    if (reached > saved) saveStep(lesson.id, nameAt(lesson, reached));
    setPlace({ index: to, beat: at ?? (back && target?.kind === "show" ? target.beats.length - 1 : 0), replay: 0, still: back });
    setPicks([]);
    setEarly(0);
    setHint(false);
    // The columns stay, so each one goes back to its top. On a phone the part around them scrolls.
    if (page.current) for (const el of [page.current, ...page.current.children]) el.scrollTop = 0;
  };
  const next = () => {
    if (answer !== undefined && !seen()) return;
    if (!show || beat >= show.beats.length - 1) return go(index + 1);
    sound("next");
    if (index === saved && beat + 1 > (get().lessons[lesson.id]?.beat ?? 0)) saveStep(lesson.id, nameAt(lesson, index), beat + 1);
    setPlace({ ...place, beat: beat + 1, still: false });
  };
  const back = (show && beat > 0) || index > first ? () => {
    if (show && beat > 0) setPlace({ ...place, beat: beat - 1, still: true });
    else go(index - 1, true);
  } : undefined;
  const jump = (part: LessonPart) => {
    const key = `l-${lesson.question}`;
    if (part.cases) saveDraft(key, openCases(get().drafts[key]));
    go(part.step, true, 0);
  };
  const again = () => setPlace({ ...place, replay: replay + 1, still: false });
  // The first press jumps to the end of a movement, so that nobody misses the words that come after it.
  const enter = () => { if (![...(page.current?.querySelectorAll("[data-moves]") ?? [])].map(settle).some(Boolean)) next(); };

  const give = (a: Answer) => {
    // The order and the number were chosen before.
    if (question?.kind === "choice" && question.guess) sound("choose");
    else if (question?.kind === "choice" || question?.kind === "pick-page") answered(isRight(question, a));
    else if (question) sound(isRight(question, a) ? "right" : "notquite");
    setAnswers((all) => ({ ...all, [index]: a }));
  };
  const pick = (item: string) => {
    if (!picks.includes(item)) sound("choose");
    setPicks((p) => (p.includes(item) ? p : [...p, item]));
  };
  const undo = () => { setPicks((p) => p.slice(0, -1)); setEarly(0); };
  const missing = question?.kind === "order" ? question.items.length - picks.length : 0;
  const check = () => (missing ? setEarly(early + 1) : give(picks));
  // Only a lesson with a list to choose from needs the control, and it is there before the reader comes to it.
  const chooses = lesson.steps.some((s) => s.kind === "pick-page");
  useEffect(() => (chooses ? whenIdle(loadChoose) : undefined), [chooses]);

  // A screen reader and the keyboard start from the new text. The option that had focus is gone after an answer, so the main button takes it.
  const focusText = useEffectEvent(() => {
    // A gap in the code has taken the focus already.
    if (moved.current && answer === undefined && !document.activeElement?.closest("[data-gap]")) document.getElementById("ask")?.focus({ preventScroll: true });
  });
  useEffect(() => focusText(), [index]);
  useEffect(() => { if (answer !== undefined) { showResult(); focusNext(); } }, [answer]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // The ending has its own keys.
    if (isTyping(e) || index === last) return;
    if (e.key === "Backspace" || e.key === "ArrowLeft") {
      // In an order step, Backspace first takes back the last click.
      if (e.key === "Backspace" && picks.length && answer === undefined) undo();
      else if ((e.target as HTMLElement).closest("pre")) return;
      // A build has its own way back, through its parts.
      else if (step?.kind === "build") document.querySelector<HTMLElement>(".lesson-back")?.click();
      else if (back) back();
      else return;
      e.preventDefault();
      return;
    }
    // The digits of an answer go into its field, also when the reader has not clicked it. The key itself still types.
    if (question?.kind === "number" && answer === undefined && /^[\d.]$/.test(e.key)) { document.getElementById(NUMBER_FIELD)?.focus(); return; }
    const free = !onControl(e), n = question?.kind === "order" && LETTERS.includes(e.key.toUpperCase()) ? LETTERS.indexOf(e.key.toUpperCase()) + 1 : Number(e.key);
    if (e.key === "Enter") {
      // An option that already has its place does nothing with Enter, so Enter sends the order from there too.
      if (!free && !(e.target as HTMLElement).closest(".lesson-text [aria-pressed=true]")) return;
      if (index === 0) go(1);
      else if (show) enter();
      else pressNext();
    } else if (question && answer === undefined && e.key.toLowerCase() === "h") setHint(true);
    else if (step?.kind === "build" && e.key.toLowerCase() === "h") document.getElementById("hint")?.click();
    else if (question?.kind === "choice" && answer === undefined && n >= 1 && n <= order.length) give(order[n - 1]!);
    else if (question?.kind === "order" && answer === undefined && n >= 1 && n <= question.items.length) {
      pick(mixed(question.items)[n - 1]!);
      // Undo can still have the focus, and then Enter would take the last item away.
      if (!free) focusNext();
    } else return;
    // Without this, the same press goes on to the button that gets the focus now, and leaves the result unseen.
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  if (index === last) return <End lesson={lesson} onJump={jump} onLeave={index > first ? () => go(index - 1, true) : undefined} />;

  const within = show ? beat / show.beats.length : answer === undefined ? 0 : 1;
  const placeAt = (step: number, share: number) => placeIn(lesson, { lessons: { [lesson.id]: { step: nameAt(lesson, step), done: null } }, drafts: get().drafts, gaps }, share);
  const here = placeAt(index, within), far = saved > index ? placeAt(saved, 0) : here;
  const bar = (
    <LessonBar lesson={lesson} place={{ ...far, part: here.part }} onJump={jump} pipe={step ? pipeAt(lesson, index - 1, show ? beat : 0) : undefined}
      read={show ? { step: index, beat } : source ? { step: taught + 1, beat: 99 } : undefined} onRead={(step, beat) => go(step, true, beat)} />
  );

  if (!step) return <Screen bar={bar} foot={<Foot><MainButton onClick={() => go(1)}>Start</MainButton></Foot>}><Start lesson={lesson} /></Screen>;

  const coming = lesson.steps[index], near = step.kind === "build" ? step : coming?.kind === "build" ? coming : undefined;

  const at = show ? beat : answer === undefined ? 0 : 1, moment = { step: index - 1, at };
  const before = at > 0 ? { step: index - 1, at: at - 1 } : index > 1 ? { step: index - 2, at: 99 } : undefined;
  const late = !pictured && answer !== undefined && question?.panelAfter ? panelAt(lesson, index - 1, 1) : undefined;

  // The key makes "Check" a new button. Otherwise the click on "Continue" that brings it would also send the empty form.
  const main = !show && !question ? null : show ? <MainButton onClick={enter}>Continue</MainButton>
    : answer !== undefined ? <MainButton onClick={next}>Continue</MainButton>
      : question!.kind === "order" ? <MainButton aria-disabled={missing > 0} onClick={check}>Check my order</MainButton>
        : question!.kind === "number" ? <MainButton key="check" type="submit" form={NUMBER_FORM}>Check</MainButton>
          : <MainButton disabled enter={false}>{question!.kind === "choice" ? (question!.guess ? "Make a guess" : "Choose an answer") : "Choose a page"}</MainButton>;

  const screen = step.kind === "build" ? null : step.kind === "rest" ? (
    <Screen bar={bar} foot={
      <Foot onBack={back} two>
        <MainButton onClick={() => go(index + 1)}>Continue: how it works</MainButton>
        <Button asChild variant="ghost" size="lg"><Link to="/course">Stop here for today</Link></Button>
      </Foot>
    }><Rest key={index} step={step} /></Screen>
  ) : (
    <Screen bar={bar} foot={<Foot onBack={back}>{main}</Foot>}>
      <main ref={page} className={show ? `lesson-sides lesson-story ${show.wide ? "lesson-wide" : ""}` : pictured ? cn("lesson-sides lesson-ask-first", answer !== undefined && "lesson-answered", question?.panelAfter && "lesson-shows-answer") : "lesson-page lesson-alone"}>
        <section aria-label="Lesson step" className="lesson-text">
          {show ? <ShowText key={index} id="ask" step={show} beat={beat} still={still} onReplay={again} />
            : <StepText key={index} step={question!} order={order} answer={answer} onAnswer={give} picks={picks} onPick={pick} onUndo={undo} early={early} hint={hint} onHint={() => setHint(true)} onLook={source && !(question!.kind === "choice" && question!.guess) ? () => over.show({ kind: "again", lesson, step: taught }) : undefined}
              after={late ? <div className="look lesson-after"><Look lesson={lesson} moment={moment} panel={late} answered replay={0} still={false} /></div> : null} />}
        </section>
        {show || pictured ? (
          <Picture lesson={lesson} moment={moment} before={before} replay={replay} still={still} answered={answer !== undefined}
            onReplay={show ? again : undefined} onPick={question?.kind === "pick-page" && answer === undefined ? give : undefined} />
        ) : null}
      </main>
      {over.panel}
    </Screen>
  );
  return (
    <>
      {screen}
      {/* One step before the build, it gets ready unseen. It has one place in the tree, so the running Python goes along. */}
      {near ? <BuildPlace key={near.id} lesson={lesson.id} step={near} active={near === step} bar={bar} onBack={back} onNext={() => go(index + 1)} /> : null}
    </>
  );
}
