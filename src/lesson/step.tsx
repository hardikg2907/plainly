import { useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import type { AskStep } from "@/content/types";
import { data } from "@/lib/search";
import { cn } from "@/lib/utils";
import { type Answer, correctText, isRight, mixed, readNumber } from "./logic";
import { shortTitle } from "./panels/map";

const option = "flex w-full items-center gap-3 rounded-[24px] border-[1.5px] border-foreground px-4 py-2.5 text-left text-[16px] leading-snug font-medium hover:bg-accent";
const Key = ({ n }: { n: number }) => <kbd aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-muted font-sans text-[13px] text-muted-foreground">{n}</kbd>;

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
  onNext: () => void;
  /** Goes back to the picture that answers this question. */
  onAgain?: () => void;
  hint: boolean;
}

export function StepText({ step, order, answer, onAnswer, picks, onPick, onUndo, onNext, onAgain, hint }: Props) {
  const open = answer === undefined;
  const right = !open && isRight(step, answer);
  return (
    <div className="flex animate-fade flex-col gap-4">
      {/* The example leaves after the answer, so the explanation fits on the screen. */}
      {open ? step.teach?.map((t) => <p key={t} className="prose-teach"><RichText text={t} /></p>) : null}
      <h2 tabIndex={-1} id="ask" className="max-w-[30em] font-serif text-[26px] leading-snug font-medium min-[900px]:text-[28px]"><RichText text={step.ask} /></h2>
      {open ? (
        <>
          {step.kind === "choice" ? (
            <ul className="flex flex-col gap-2.5">
              {order.map((o, i) => (
                <li key={o}><button type="button" className={option} onClick={() => onAnswer(o)}><Key n={i + 1} /><span><RichText text={step.options[o]!} words={false} /></span></button></li>
              ))}
            </ul>
          ) : null}
          {step.kind === "order" ? <Order items={step.items} picks={picks} onPick={onPick} onUndo={onUndo} onCheck={() => onAnswer(picks)} /> : null}
          {step.kind === "number" ? <NumberForm unit={step.unit} onAnswer={onAnswer} /> : null}
          {step.kind === "pick-page" ? <PageList onAnswer={onAnswer} /> : null}
          {hint ? <p className="animate-fade border-l-[3px] pl-3.5 text-[16px] text-muted-foreground"><b className="font-semibold">Hint.</b> <RichText text={step.hint} /></p> : null}
        </>
      ) : null}
      <div aria-live="polite" className="flex flex-col gap-3">
        {open ? null : <Verdict step={step} answer={answer} right={right} />}
        {!open ? step.then.map((t) => <p key={t} className="prose-teach animate-fade"><RichText text={t} /></p>) : null}
      </div>
      {open ? null : (
        <div className="flex flex-wrap gap-2.5">
          <Button autoFocus onClick={onNext}>Continue</Button>
          {right || !onAgain ? null : <Button variant="ghost" onClick={onAgain}>See the picture again</Button>}
        </div>
      )}
    </div>
  );
}

function Verdict({ step, answer, right }: { step: AskStep; answer: Answer; right: boolean }) {
  const miss = step.kind === "choice" && !right ? step.miss[answer as number] : undefined;
  const chosen = step.kind === "choice" ? step.options[answer as number] : step.kind === "pick-page" ? shortTitle(answer as string) : null;
  return (
    <div className={cn("animate-fade rounded-[10px] px-4 py-2.5", right ? "bg-good-soft" : "bg-bad-soft")}>
      <p className={cn("font-semibold", right ? "text-good" : "text-bad")}>{right ? "✓ Yes, that is right." : "✕ Not quite."}</p>
      {!right && chosen ? <p className="text-[14px] text-muted-foreground">You chose: <RichText text={chosen} words={false} /></p> : null}
      {miss ? <p className="my-1 font-serif text-[17px] leading-snug"><RichText text={miss} words={false} /></p> : null}
      {step.kind === "order" ? (
        <>
          {right ? null : <p className="text-[15px]">The right order:</p>}
          <ol className="list-decimal pl-5 text-[15px]">{step.items.map((item) => <li key={item}>{item}</li>)}</ol>
        </>
      ) : <p className="text-[15px]">{right ? "" : "The answer: "}<RichText text={correctText(step)} words={false} /></p>}
    </div>
  );
}

function Order({ items, picks, onPick, onUndo, onCheck }: { items: string[]; picks: string[]; onPick: (item: string) => void; onUndo: () => void; onCheck: () => void }) {
  const shown = mixed(items);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[14px] text-muted-foreground">Click the steps in order, or press their numbers.</p>
      {picks.length ? (
        <ol aria-label="Your order" aria-live="polite" className="flex flex-col gap-1.5">
          {picks.map((p, i) => <li key={p} className="flex animate-fade gap-3 rounded-[10px] bg-muted px-4 py-2"><b>{i + 1}.</b>{p}</li>)}
        </ol>
      ) : null}
      <ul className="flex flex-col gap-2.5">
        {shown.map((item, i) => picks.includes(item) ? null : (
          <li key={item}><button type="button" className={option} onClick={() => onPick(item)}><Key n={i + 1} />{item}</button></li>
        ))}
      </ul>
      {picks.length ? (
        <div className="flex gap-2.5">
          {picks.length === items.length ? <Button autoFocus onClick={onCheck}>Check my order</Button> : null}
          <Button variant="ghost" onClick={onUndo}>Undo</Button>
        </div>
      ) : null}
    </div>
  );
}

function NumberForm({ unit, onAnswer }: { unit?: string; onAnswer: (n: number) => void }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  return (
    <form noValidate className="flex flex-col gap-3" onSubmit={(e) => {
      e.preventDefault();
      const n = readNumber(text);
      if (n === null) setBad(true);
      else onAnswer(n);
    }}>
      <div className="flex items-baseline gap-3">
        <input className="field max-w-36" inputMode="decimal" autoComplete="off" aria-labelledby="ask" aria-describedby={unit ? "unit" : undefined} aria-invalid={bad} value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} />
        {unit ? <span id="unit" className="font-serif text-[19px]">{unit}</span> : null}
      </div>
      {bad ? <p role="alert" className="text-bad">Type a number, such as 3 or 0.5.</p> : null}
      <div><Button type="submit">Check</Button></div>
    </form>
  );
}

/** The same choice as a click on the map, for keyboard and screen reader use. */
function PageList({ onAnswer }: { onAnswer: (page: string) => void }) {
  return (
    <details>
      <summary className="w-fit rounded-full py-1 text-[14px] text-muted-foreground underline underline-offset-4">Choose from a list instead</summary>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {data.pages.filter((p) => data.map.pages[p.id]).map((p) => (
          <li key={p.id}><Button variant="outline" size="sm" onClick={() => onAnswer(p.id)}>{shortTitle(p.id)}</Button></li>
        ))}
      </ul>
    </details>
  );
}
