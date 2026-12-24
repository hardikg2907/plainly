import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { LESSONS } from "@/content/lessons";
import { QUESTIONS } from "@/content/questions";
import { get, saveDay0, useSelect } from "@/lib/store";
import { anyLessonDone, day0At } from "@/progress/logic";
import { Over, SaveWarning } from "@/progress/parts";
import { StudyDays } from "@/progress/study-days";

const TITLE = "Before you start";
const FIRST = LESSONS[0]!;

function Ask({ index, onNext, onBack }: { index: number; onNext: () => void; onBack: () => void }) {
  const q = QUESTIONS[index]!;
  const [text, setText] = useState(() => get().day0[q.id] ?? "");
  const box = useRef<HTMLTextAreaElement>(null);
  const save = (answer: string) => { saveDay0(q.id, answer.trim()); onNext(); };

  useEffect(() => box.current?.focus({ preventScroll: true }), []);
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // A held key must not run through all ten questions.
    if (e.key !== "Enter" || e.repeat || e.isComposing || e.shiftKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t !== box.current && t.closest("a, button, input, textarea, [role=dialog]")) return;
    if (!text.trim()) save("");
    else if (e.metaKey || e.ctrlKey) save(text);
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <Page title={TITLE} heading={
      <>
        <Over>
          <span className="mb-2 block">Question {index + 1} of {QUESTIONS.length}</span>
          <span aria-hidden="true" className="mb-8 flex gap-1">
            {QUESTIONS.map((x, i) => <span key={x.id} className={`h-1 flex-1 rounded-full ${i <= index ? "bg-foreground" : "bg-border"}`} />)}
          </span>
        </Over>
        <span id="ask" className="block text-balance">{q.text}</span>
      </>
    }>
      <div className="flex flex-col gap-5">
        <p id="rough" className="prose-teach -mt-4 text-pretty text-muted-foreground">A rough answer is fine.{index === 0 ? " Nobody marks it, and most of these are new to you." : ""}</p>
        <textarea ref={box} className="field min-h-24 resize-y" aria-labelledby="ask" aria-describedby="rough keys" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={!text.trim()} onClick={() => save(text)}>Save answer</Button>
          <Button variant="outline" onClick={() => save("")}>No idea yet</Button>
          <p id="keys" className="text-[14px] text-muted-foreground max-sm:hidden">{text.trim() ? "Ctrl or ⌘ with Enter saves" : "Enter in the empty box means “No idea yet”"}</p>
        </div>
        <div className="mt-4 flex min-h-9 items-center justify-between">
          {index > 0 ? <Button variant="ghost" size="sm" className="-ml-3.5" onClick={onBack}>‹ Back</Button>
            : <Link to={`/lesson/${FIRST.id}`} className="text-[14px] text-muted-foreground underline underline-offset-4 hover:text-foreground">Skip these questions and start the first lesson</Link>}
        </div>
        <SaveWarning />
      </div>
    </Page>
  );
}

function Finish({ onBack }: { onBack: () => void }) {
  const known = useSelect((p) => QUESTIONS.filter((q) => p.day0[q.id]?.trim()).length);
  useEffect(() => document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }), []);
  return (
    <Page title={TITLE} heading="This is your starting point." intro={
      <p>{known ? `You wrote ${known} of ${QUESTIONS.length} answers.` : "You start from zero, and the lessons do too."} These answers come back later, next to your new ones. Then you can see what changed.</p>
    }>
      <StudyDays />
      <div className="flex flex-col gap-3">
        <div><Button asChild className="min-h-12 px-7 text-[17px]"><Link to={`/lesson/${FIRST.id}`}>Start the first lesson</Link></Button></div>
        <p className="text-muted-foreground">{FIRST.title}, about {FIRST.minutes} minutes</p>
      </div>
      <div><Button variant="ghost" size="sm" className="-ml-3.5" onClick={onBack}>‹ Back to the questions</Button></div>
      <SaveWarning />
    </Page>
  );
}

export default function DayZero() {
  // After a lesson, a new day 0 answer would not be a "before" any more.
  const locked = useSelect(anyLessonDone);
  const [index, setIndex] = useState(() => { const at = day0At(get()); return at < 0 ? QUESTIONS.length : at; });
  const move = (to: number) => { setIndex(to); window.scrollTo(0, 0); };
  if (locked) {
    return (
      <Page title="Study days" intro="Your week on the Today page follows these days. Only a missed study day ends your streak.">
        <StudyDays />
        <div><Button asChild><Link to="/">Back to Today</Link></Button></div>
        <SaveWarning />
      </Page>
    );
  }
  if (index >= QUESTIONS.length) return <Finish onBack={() => move(QUESTIONS.length - 1)} />;
  return <Ask key={index} index={index} onNext={() => move(index + 1)} onBack={() => move(index - 1)} />;
}
