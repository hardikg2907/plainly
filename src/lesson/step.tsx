import { LightbulbIcon, RepeatIcon, SquareIcon, Undo2Icon } from "lucide-react";
import { useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import type { AskStep } from "@/content/types";
import { type Answer, correctText, isRight, mixed, readNumber } from "./logic";
import { Marked, Option, Result } from "./option";
import { shortTitle } from "./panels/map";
import { PAGES } from "./panels/map.data";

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
  /** Plays the picture that answers this question, next to the text. */
  onFilm?: () => void;
  filming: boolean;
}

export function StepText({ step, order, answer, onAnswer, picks, onPick, onUndo, early, hint, onHint, onFilm, filming }: Props) {
  const open = answer === undefined;
  const right = !open && isRight(step, answer);
  return (
    <div className="flex animate-fade flex-col gap-5 short:gap-3.5">
      {/* The example leaves after the answer, so the explanation fits on the screen. */}
      {open ? step.teach?.map((t) => <p key={t} className="type-teach text-muted-foreground"><RichText text={t} /></p>) : null}
      <h2 tabIndex={-1} id="ask" className="lesson-ask"><RichText text={step.ask} /></h2>
      {open ? (
        <>
          {step.kind === "choice" ? (
            <ul className="flex flex-col gap-2.5">
              {order.map((o, i) => <li key={o}><Option n={i + 1} onClick={() => onAnswer(o)}><RichText text={step.options[o]!} words={false} /></Option></li>)}
            </ul>
          ) : null}
          {step.kind === "order" ? <Order items={step.items} picks={picks} onPick={onPick} onUndo={onUndo} early={early} /> : null}
          {step.kind === "number" ? <NumberForm unit={step.unit} onAnswer={onAnswer} /> : null}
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
            {step.then.map((t) => <p key={t} className="text-[1.0625rem] leading-normal text-pretty"><RichText text={t} /></p>)}
          </>
        )}
      </div>
      {open || right || !onFilm ? null : (
        <div><Button variant="outline" size="sm" onClick={onFilm}>{filming ? <><SquareIcon />Stop the picture</> : <><RepeatIcon />Show the picture again</>}</Button></div>
      )}
    </div>
  );
}

function Verdict({ step, answer, right }: { step: AskStep; answer: Answer; right: boolean }) {
  const miss = step.kind === "choice" && !right ? step.miss[answer as number] : undefined;
  const chosen = step.kind === "choice" ? step.options[answer as number] : step.kind === "pick-page" ? shortTitle(answer as string) : step.kind === "number" ? String(answer) : null;
  return (
    <>
      <Result right={right} />
      {!right && step.kind === "order" ? <Marked right={false} label="Your order"><Items items={answer as string[]} /></Marked> : null}
      {!right && chosen ? <Marked right={false} label="You chose" why={miss ? <RichText text={miss} words={false} /> : undefined}><RichText text={chosen} words={false} /></Marked> : null}
      <Marked right label={right ? "You chose" : step.kind === "order" ? "The right order" : "The answer"}>
        {step.kind === "order" ? <Items items={step.items} /> : <RichText text={correctText(step)} words={false} />}
      </Marked>
    </>
  );
}

const Items = ({ items }: { items: string[] }) => <ol className="flex list-decimal flex-col gap-1 pl-5">{items.map((item) => <li key={item}>{item}</li>)}</ol>;

const intoView = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: "nearest" });
/** Every step keeps its place, so nothing moves under the pointer. A chosen one shows its number in the order. */
function Order({ items, picks, onPick, onUndo, early }: { items: string[]; picks: string[]; onPick: (item: string) => void; onUndo: () => void; early: number }) {
  const missing = items.length - picks.length;
  return (
    <div className="flex flex-col gap-3">
      <p className="type-label text-muted-foreground">Click them from first to last, or press their numbers.</p>
      <ul className="flex flex-col gap-2.5">
        {mixed(items).map((item, i) => <li key={item}><Option n={i + 1} chosen={picks.indexOf(item) + 1} onClick={() => onPick(item)}>{item}</Option></li>)}
      </ul>
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" className={picks.length ? undefined : "invisible"} onClick={onUndo}><Undo2Icon />Undo</Button>
        {early && missing ? <p key={early} ref={intoView} role="alert" className="type-label text-bad">Choose {missing} more, then check your order.</p> : null}
      </div>
    </div>
  );
}

/** The main button in the bottom bar sends this form. */
export const NUMBER_FORM = "number-form";
function NumberForm({ unit, onAnswer }: { unit?: string; onAnswer: (n: number) => void }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  return (
    <form id={NUMBER_FORM} noValidate className="flex flex-col gap-3" onSubmit={(e) => {
      e.preventDefault();
      const n = readNumber(text);
      if (n === null) setBad(true);
      else onAnswer(n);
    }}>
      <div className="flex items-center gap-3">
        <input className="field !w-28 text-center !text-[1.375rem] font-semibold" inputMode="decimal" autoComplete="off" aria-labelledby="ask" aria-describedby={unit ? "unit" : undefined} aria-invalid={bad} value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} />
        {unit ? <span id="unit" className="type-teach">{unit}</span> : null}
      </div>
      {bad ? <p role="alert" className="type-label text-bad">Type a number, such as 3 or 0.5.</p> : null}
    </form>
  );
}

/** The same choice as a click on the map, for keyboard and screen reader use. */
function PageList({ onAnswer }: { onAnswer: (page: string) => void }) {
  return (
    <details>
      <summary className="type-label relative w-fit before:absolute before:inset-x-0 before:-inset-y-1.5 font-medium text-primary-ink underline underline-offset-4">Choose from a list instead</summary>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {PAGES.map((p) => (
          <li key={p.id}><Button variant="outline" size="sm" onClick={() => onAnswer(p.id)}>{shortTitle(p.id)}</Button></li>
        ))}
      </ul>
    </details>
  );
}
