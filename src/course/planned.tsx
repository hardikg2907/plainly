import { CircleDashedIcon } from "lucide-react";
import { Link } from "@/components/link";
import { List, Row } from "@/components/list";
import { Button } from "@/components/ui/button";
import { PLANNED } from "@/content/planned";
import { useProgress } from "@/lib/store";
import { currentChapter } from "@/progress/logic";

/** A chapter that is not written yet: what it will teach, and the questions that it will answer. */
export default function Planned({ chapter }: { chapter: string }) {
  const now = currentChapter(useProgress()), plan = PLANNED[chapter]!;
  return (
    <>
      <section aria-labelledby="planned" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl border bg-panel px-5 py-6 min-[700px]:px-8">
        <div className="min-w-0 flex-1 basis-80">
          <h2 id="planned" className="type-section flex items-center gap-2.5"><CircleDashedIcon aria-hidden="true" className="size-[1.375rem] shrink-0 text-muted-foreground" />This chapter is planned</h2>
          <p className="mt-1.5 max-w-[65ch] text-[1.0625rem] text-pretty text-muted-foreground">{plan.text} The lessons are not written yet.</p>
        </div>
        <Button asChild variant="outline" className="max-w-full shrink"><Link to="/course">Go to “{now.title}”</Link></Button>
      </section>
      <section aria-labelledby="will">
        <h2 id="will" className="type-section mb-3">What you will learn, and be able to answer</h2>
        <List>{plan.lessons.map((l, i) => <Row key={l.id} art={<span className="type-row text-muted-foreground">{i + 1}</span>} title={l.title} line={l.line} more={l.question} state="open" note="Planned" />)}</List>
      </section>
    </>
  );
}
