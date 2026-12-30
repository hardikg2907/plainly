import { CheckIcon, LightbulbIcon, RepeatIcon, Undo2Icon } from "lucide-react";
import { type ReactNode, Suspense, useState } from "react";
import { AskText } from "@/components/ask-text";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import type { AskStep } from "@/content/types";
import { type Answer, correctText, isRight, mixed, readNumber, withUnit } from "./logic";
import { cn } from "@/lib/utils";
import { Choose } from "./load";
import { Guessed, Marked, Option, placeName, Result } from "./option";
import { PAGES } from "./space/space.data";

interface Props {
  step: AskStep;
  /** The options of a choice in the order on screen. */
  order: number[];
  answer: Answer | undefined;
  onAnswer: (a: Answer) => void;
  /** Items clicked so far in an "order" step. */
  picks: string[];
  onPick: (item: string) => void;
  onUndo: () => void;
  /** How often the reader sent an order that is not complete. */
  early: number;
  hint: boolean;
  onHint: () => void;
  /** Opens the thoughts that answer this question. */
  onLook?: () => void;
  /** The picture of the answer, where the question has none. */
  after?: ReactNode;
}

export function StepText({ step, order, answer, onAnswer, picks, onPick, onUndo, early, hint, onHint, onLook, after }: Props) {
  const open = answer === undefined;
  const right = !open && isRight(step, answer);
  return (
    <div className="flex animate-fade flex-col gap-5 short:gap-3.5">
      {/* The example leaves after the answer, so the explanation fits on the screen. */}
      {open ? step.teach?.map((t) => <p key={t} className="type-teach text-muted-foreground"><RichText text={t} /></p>) : null}
      {/* The question is about this text, so it stands before the question. */}
      {step.panel?.p === "piece" && (open || !step.panelAfter) ? <p className="w-fit rounded-lg border bg-panel px-4 py-3 text-[1.125rem] leading-snug font-medium">{step.panel.text}</p> : null}
      <h2 tabIndex={-1} id="ask" className="lesson-ask"><AskText text={step.ask} /></h2>
      {open && step.kind === "choice" && step.guess ? <p className="type-label -mt-2 text-muted-foreground">Make a guess. There is no wrong answer here.</p> : null}
      {open ? (
        <>
          {step.kind === "choice" ? (
            <ul className="flex flex-col gap-2.5">
              {order.map((o, i) => <li key={o}><Option n={i + 1} onClick={() => onAnswer(o)}><RichText text={step.options[o]!} words={false} /></Option></li>)}
            </ul>
          ) : null}
          {step.kind === "order" ? <Order items={step.items} picks={picks} onPick={onPick} onUndo={onUndo} early={early} /> : null}
          {step.kind === "number" ? <NumberForm value={step.value} unit={step.unit} onAnswer={onAnswer} /> : null}
          {step.kind === "pick-page" ? <PageList onAnswer={onAnswer} /> : null}
          <div role="status">
            {hint ? (
              <p className="flex animate-fade gap-3 rounded-lg bg-secondary px-4 py-3 text-[1.0625rem] leading-normal"><LightbulbIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" /><span><span className="sr-only">Hint: </span><RichText text={step.hint} /></span></p>
            ) : <Button variant="ghost" size="sm" className="-ml-3.5" onClick={onHint}><LightbulbIcon />Show a hint</Button>}
          </div>
        </>
      ) : null}
      <div aria-live="polite" className={open ? "hidden" : "flex animate-fade flex-col gap-4 short:gap-2.5"}>
        {open ? null : (
          <>
            <Verdict step={step} answer={answer} right={right} />
            {step.then.map((t) => <p key={t} className="text-[1.125rem] leading-normal text-pretty"><RichText text={t} /></p>)}
            {after}
          </>
        )}
      </div>
      {open || right || !onLook ? null : <div><Button variant="outline" size="sm" onClick={onLook}><RepeatIcon />Look at the picture again</Button></div>}
    </div>
  );
}

function Verdict({ step, answer, right }: { step: AskStep; answer: Answer; right: boolean }) {
  const miss = step.kind === "choice" && !right ? step.miss[answer as number] : undefined;
  const chosen = step.kind === "choice" ? step.options[answer as number] : step.kind === "pick-page" ? nameOf(answer as string) : step.kind === "number" ? withUnit(answer as number, step.unit) : null;
  const yours = step.kind === "number" ? "Your answer" : "You chose";
  if (step.kind === "order") return <><Result right={right} /><InOrder items={step.items} given={answer as string[]} right={right} /></>;
  if (step.kind === "choice" && step.guess) return <Guessed same={right} guess={<RichText text={chosen!} words={false} />} why={miss ? <RichText text={miss} words={false} /> : undefined} came={<RichText text={correctText(step)} words={false} />} />;
  return (
    <>
      <Result right={right} />
      {!right && chosen ? <Marked right={false} label={yours} why={miss ? <RichText text={miss} words={false} /> : undefined}><RichText text={chosen} words={false} /></Marked> : null}
      <Marked right label={right && step.kind !== "number" ? "You chose" : "The answer"}>
        <RichText text={correctText(step)} words={false} />
      </Marked>
    </>
  );
}

const nameOf = (id: string) => PAGES.find((p) => p.id === id)!.name;

/** One list in the right order. Each line says where the reader had it, so nobody has to compare two lists. */
const InOrder = ({ items, given, right }: { items: string[]; given: string[]; right: boolean }) => (
  <ol aria-label="The right order" className="flex flex-col divide-y rounded-lg border bg-card">
    {items.map((item, i) => {
      const had = given.indexOf(item) === i;
      return (
        <li key={item} className="flex items-baseline gap-3.5 px-4 py-2.5 text-[1.0625rem] leading-snug">
          <span className="w-9 shrink-0 font-semibold text-muted-foreground">{placeName(i + 1)}</span>
          {/* On a phone, the note follows the words, so it takes no line of its own. */}
          <span className="flex-1 min-[600px]:flex min-[600px]:items-baseline min-[600px]:gap-3.5">
            <span className="mr-2 flex-1 font-medium">{item}</span>
            {right ? null : <span className={cn("type-label inline-flex items-center gap-1.5 font-semibold whitespace-nowrap", had ? "text-good" : "text-bad")}>{had ? <><CheckIcon aria-hidden="true" className="size-4" strokeWidth={2.6} /><span className="self-baseline">you had this</span></> : `you had it ${placeName(given.indexOf(item) + 1)}`}</span>}
          </span>
        </li>
      );
    })}
  </ol>
);

const intoView = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: "nearest" });
export const LETTERS = ["A", "B", "C", "D", "E", "F"];
/** Every step keeps its place, so nothing moves under the pointer. An open one shows a letter, and a chosen one its place, so nobody can mix them up. */
function Order({ items, picks, onPick, onUndo, early }: { items: string[]; picks: string[]; onPick: (item: string) => void; onUndo: () => void; early: number }) {
  const missing = items.length - picks.length;
  return (
    <div className="flex flex-col gap-3">
      <p className="type-label text-muted-foreground">Click them from first to last, or press their letters.</p>
      <ul className="flex flex-col gap-2.5">
        {mixed(items).map((item, i) => <li key={item}><Option n={LETTERS[i]!} chosen={picks.indexOf(item) + 1} onClick={() => onPick(item)}>{item}</Option></li>)}
      </ul>
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" className={picks.length ? undefined : "invisible"} onClick={onUndo}><Undo2Icon />Undo</Button>
        {early && missing ? <p key={early} ref={intoView} role="alert" className="type-label text-bad">Choose {missing} more, then check your order.</p> : null}
      </div>
    </div>
  );
}

/** The main button in the bottom bar sends this form. */
export const NUMBER_FORM = "number-form", NUMBER_FIELD = "number-field";
/** "of 4" also says what the highest answer can be. */
const highest = (unit?: string) => Number(/^of (\d+)$/.exec(unit ?? "")?.[1] ?? Infinity);
function NumberForm({ value, unit, onAnswer }: { value: number; unit?: string; onAnswer: (n: number) => void }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState("");
  return (
    <form id={NUMBER_FORM} noValidate className="flex flex-col gap-3" onSubmit={(e) => {
      e.preventDefault();
      const n = readNumber(text, { value, unit });
      if (n === null) setBad("Type a number, such as 3 or 0.5.");
      else if (n > highest(unit)) setBad(`There are only ${highest(unit)}. Type a number up to ${highest(unit)}.`);
      else return onAnswer(n);
      e.currentTarget.querySelector("input")!.focus();
    }}>
      <div className="flex items-center gap-3">
        <input id={NUMBER_FIELD} className="field !w-28 text-center !text-[1.375rem] font-semibold" inputMode="decimal" autoComplete="off" aria-labelledby="ask" aria-describedby={unit ? "unit" : undefined} aria-invalid={bad !== ""} value={text} onChange={(e) => { setText(e.target.value); setBad(""); }} />
        {unit ? <span id="unit" className="type-teach">{unit}</span> : null}
      </div>
      {bad ? <p role="alert" className="type-label text-bad">{bad}</p> : null}
    </form>
  );
}

/** The same choice as a click on the map, for keyboard and screen reader use. */
function PageList({ onAnswer }: { onAnswer: (page: string) => void }) {
  return (
    // It keeps its room while the control loads.
    <div className="min-h-11 max-w-[24rem]"><Suspense><Choose label="Choose the page from a list" empty="Or choose from a list" options={PAGES.map((p) => ({ value: p.id, text: p.name }))} onChoose={onAnswer} /></Suspense></div>
  );
}
