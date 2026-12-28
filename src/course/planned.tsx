import { useState } from "react";
import { Field } from "@/components/field";
import { Link } from "@/components/link";
import { List, Row } from "@/components/list";
import { Button } from "@/components/ui/button";
import { Stack } from "@/home/stack";
import { PLANNED } from "@/content/planned";
import { useProgress } from "@/lib/store";
import { currentChapter } from "@/progress/logic";

/** A chapter that is not written yet: what it will teach, and the questions that it will answer. */
export default function Planned({ chapter }: { chapter: string }) {
  const now = currentChapter(useProgress()), plan = PLANNED[chapter]!;
  const [on, setOn] = useState<number | null>(null);
  return (
    <>
      <Field>
        <section aria-labelledby="planned" className="grid items-center gap-x-12 gap-y-8 min-[1044px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="min-w-0">
            <p className="mb-1 text-[1.0625rem] text-hero-muted">{plan.lessons.length} lessons, not written yet</p>
            <h2 id="planned" className="type-step text-balance">This chapter is planned</h2>
            <p className="mt-2.5 mb-6 max-w-[34rem] text-[1.1875rem] leading-[1.4] text-pretty text-hero-muted">{plan.text}</p>
            <Button asChild variant="hero" size="lg" className="max-w-full shrink"><Link to="/course">Go to “{now.title}”</Link></Button>
          </div>
          <Stack chapter={chapter} on={on} onPoint={setOn} layers={plan.lessons.map((l) => ({ id: l.id, title: l.title, look: "ready" }))} className="min-[600px]:max-w-[33rem] min-[600px]:justify-self-center" />
        </section>
      </Field>
      <section aria-labelledby="will">
        <h2 id="will" className="type-section mb-3">What you will learn, and be able to answer</h2>
        <List onPointerOver={(e) => { const row = (e.target as Element).closest("li"); setOn(row ? [...e.currentTarget.children].indexOf(row) : null); }} onPointerLeave={() => setOn(null)}>{plan.lessons.map((l, i) => <Row key={l.id} art={<span className="type-row text-muted-foreground">{i + 1}</span>} title={l.title} line={l.line} more={l.question} state="open" note="Planned" />)}</List>
      </section>
    </>
  );
}
