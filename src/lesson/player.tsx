import { LightbulbIcon } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import type { Lesson } from "@/content/types";
import { plain } from "@/lib/markup";
import { STACKED, useMedia } from "@/lib/media";
import { get, saveDraft, saveStep, useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { answered, sound } from "@/sound/play";
import { LessonBar } from "./bar";
import { End } from "./end";
import { type Answer, isRight, lastShow, mixed, optionOrder } from "./logic";
import { Picture } from "./picture";
import { endsPart, type LessonPart, openEnding } from "./parts";
import { placeIn } from "./place";
import { focusNext, Foot, isTyping, MainButton, onControl, pressNext, Screen } from "./screen";
import { seen, showResult } from "./seen";
import { ShowText } from "./show";
import { settle } from "./stage";
import { Start } from "./start";
import { NUMBER_FORM, StepText } from "./step";

/** Where the reader is. `still` shows the picture at its end, for a reader who goes back or comes back. */
interface Place { index: number; beat: number; replay: number; still: boolean }

/** Time to read the words of a beat and to see it move, while a picture plays by itself. */
const readingTime = (text: string) => Math.max(3000, 1000 + plain(text).split(" ").length * 260);

/**
 * The saved step number: 0 is the first screen, 1 to N are the steps, and N + 1 is the last question.
 */
export function Player({ lesson }: { lesson: Lesson }) {
  const last = lesson.steps.length + 1;
  const [place, setPlace] = useState<Place>(() => ({ index: Math.min(get().lessons[lesson.id]?.step ?? 0, last), beat: 0, replay: 0, still: false }));
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [picks, setPicks] = useState<string[]>([]);
  /** How often the reader sent an order that is not complete. */
  const [early, setEarly] = useState(0);
  const [hint, setHint] = useState(false);
  /** The beat of the picture that plays again next to a question. */
  const [film, setFilm] = useState<number | null>(null);
  const moved = useRef(false);
  const page = useRef<HTMLElement>(null);
  const stacked = useMedia(STACKED);
  useTitle(lesson.title);
  const first = useSelect((p) => (p.lessons[lesson.id]?.done ? 1 : 0));

  // The saved step is the furthest one, so going back never loses it.
  const saved = useSelect((p) => p.lessons[lesson.id]?.step ?? 0);

  const { index, beat, replay, still } = place;
  const step = lesson.steps[index - 1];
  const show = step?.kind === "show" ? step : null;
  const question = step && step.kind !== "show" ? step : null;
  const order = question ? optionOrder(lesson, index - 1) : [];
  const answer = question ? answers[index] : undefined;
  const taught = lastShow(lesson, index - 1);
  const source = question ? lesson.steps[taught] : undefined;
  const reel = source?.kind === "show" ? source.beats : [];

  const go = (to: number, back = false) => {
    const target = lesson.steps[to - 1];
    moved.current = true;
    if (!back) sound(index >= saved && endsPart(lesson, index) ? "part" : "next");
    saveStep(lesson.id, Math.max(to, get().lessons[lesson.id]?.step ?? 0));
    setPlace({ index: to, beat: back && target?.kind === "show" ? target.beats.length - 1 : 0, replay: 0, still: back });
    setPicks([]);
    setEarly(0);
    setHint(false);
    setFilm(null);
    // The columns stay, so each one goes back to its top. On a phone the part around them scrolls.
    if (page.current) for (const el of [page.current, ...page.current.children]) el.scrollTop = 0;
  };
  const next = () => {
    if (answer !== undefined && !seen()) return;
    if (!show || beat >= show.beats.length - 1) return go(index + 1);
    sound("next");
    setPlace({ ...place, beat: beat + 1, still: false });
  };
  const back = (show && beat > 0) || index > first ? () => {
    if (show && beat > 0) setPlace({ ...place, beat: beat - 1, still: true });
    else go(index - 1, true);
  } : undefined;
  const jump = (part: LessonPart) => {
    const key = `l-${lesson.question}`;
    if (part.stage) saveDraft(key, openEnding(get().drafts[key], part.stage));
    go(part.step, true);
  };
  const again = () => setPlace({ ...place, replay: replay + 1, still: false });
  // Enter first jumps to the end of a movement, and then it moves on.
  const enter = () => { if (![...(page.current?.querySelectorAll("[data-moves]") ?? [])].map(settle).some(Boolean)) next(); };

  const give = (a: Answer) => {
    // The order and the number were chosen before.
    if (question?.kind === "choice" || question?.kind === "pick-page") answered(isRight(question, a));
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
  const play = () => {
    if (film !== null) return setFilm(null);
    setFilm(0);
    // On a phone the picture stands under the text.
    if (stacked) page.current?.querySelector(".lesson-picture")?.scrollIntoView({ block: "start" });
  };
  const forward = useEffectEvent(() => setFilm((f) => (f === null || f + 1 >= reel.length ? null : f + 1)));
  useEffect(() => {
    if (film === null) return;
    const timer = setTimeout(forward, readingTime(reel[film]?.say ?? ""));
    return () => clearTimeout(timer);
    // The sentences belong to the step, and a new step stops the picture.
  }, [film]);

  // A screen reader and the keyboard start from the new text. The option that had focus is gone after an answer, so the main button takes it.
  const focusText = useEffectEvent(() => {
    if (moved.current && answer === undefined) document.getElementById("ask")?.focus({ preventScroll: true });
  });
  useEffect(() => focusText(), [index]);
  useEffect(() => { if (answer !== undefined) { showResult(); focusNext(); } }, [answer]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // The ending has its own keys.
    if (isTyping(e) || index === last) return;
    if (e.key === "Backspace" || e.key === "ArrowLeft") {
      // In an order step, Backspace first takes back the last click.
      if (e.key === "Backspace" && picks.length && answer === undefined) undo();
      else if (back && !(e.target as HTMLElement).closest("pre")) back();
      else return;
      e.preventDefault();
      return;
    }
    const free = !onControl(e), n = Number(e.key);
    if (e.key === "Enter") {
      // An option that already has its place does nothing with Enter, so Enter sends the order from there too.
      if (!free && !(e.target as HTMLElement).closest(".lesson-text [aria-pressed=true]")) return;
      if (index === 0) go(1);
      else if (show) enter();
      else pressNext();
    } else if (question && answer === undefined && e.key.toLowerCase() === "h") setHint(true);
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
  const kept = lesson.steps.slice(0, answer !== undefined ? index : Math.max(0, index - 1)).filter((s) => s.kind === "show").map((s) => s.keep);
  const canHint = question !== null && answer === undefined && !hint;
  const placeAt = (step: number, share: number) => placeIn(lesson, { lessons: { [lesson.id]: { step, done: null } }, drafts: get().drafts }, share);
  const here = placeAt(index, within), far = saved > index ? placeAt(saved, 0) : here;
  const bar = (
    <LessonBar lesson={lesson} place={{ ...far, part: here.part }} onJump={jump}>
      <IconButton data-yours="" label="Hint" keys="H" aria-keyshortcuts="H" disabled={!canHint} onClick={() => setHint(true)}><LightbulbIcon /></IconButton>
    </LessonBar>
  );

  if (!step) return <Screen bar={bar} foot={<Foot><MainButton onClick={() => go(1)}>Start</MainButton></Foot>}><Start lesson={lesson} /></Screen>;

  const at = show ? beat : answer === undefined ? 0 : 1;
  const moment = film === null ? { step: index - 1, at } : { step: taught, at: film };
  const before = film !== null ? (film > 0 ? { step: taught, at: film - 1 } : moment) : at > 0 ? { step: index - 1, at: at - 1 } : index > 1 ? { step: index - 2, at: 99 } : undefined;

  const main = show ? <MainButton onClick={(e) => (e.detail === 0 ? enter() : next())}>Continue</MainButton>
    : answer !== undefined ? <MainButton onClick={next}>Continue</MainButton>
      : question!.kind === "order" ? <MainButton aria-disabled={missing > 0} onClick={check}>Check my order</MainButton>
        : question!.kind === "number" ? <MainButton type="submit" form={NUMBER_FORM}>Check</MainButton>
          : <MainButton disabled enter={false}>{question!.kind === "choice" ? "Choose an answer" : "Choose a page"}</MainButton>;

  return (
    <Screen bar={bar} foot={<Foot onBack={back}>{main}</Foot>}>
      <main ref={page} className={`lesson-sides ${show ? "lesson-story" : "lesson-ask-first"}`}>
        <section aria-label="Lesson step" className="lesson-text">
          {show ? <ShowText key={index} step={show} beat={beat} still={still} onReplay={stacked ? again : undefined} />
            : <StepText key={index} step={question!} order={order} answer={answer} onAnswer={give} picks={picks} onPick={pick} onUndo={undo} early={early} hint={hint} onHint={() => setHint(true)} onFilm={reel.length ? play : undefined} filming={film !== null} />}
        </section>
        <Picture lesson={lesson} moment={moment} before={before} replay={replay} still={still} film={film !== null} answered={answer !== undefined} kept={kept}
          onReplay={show && !stacked ? again : undefined} onPick={question?.kind === "pick-page" && answer === undefined ? give : undefined} />
      </main>
    </Screen>
  );
}
