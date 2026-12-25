import { CircleCheckIcon } from "lucide-react";
import { RichText } from "@/components/rich-text";
import type { RestStep } from "@/content/types";

/** A good place to stop. The buttons stand in the bottom bar. */
export const Rest = ({ step }: { step: RestStep }) => (
  <main className="lesson-page lesson-alone">
    <section aria-label="Lesson step" className="lesson-text">
      <div className="flex animate-fade flex-col gap-5">
        <CircleCheckIcon aria-hidden="true" strokeWidth={1.8} className="size-12 text-good" />
        <h2 tabIndex={-1} id="ask" className="lesson-ask">{step.title}</h2>
        {step.say.split("\n").map((t) => <p key={t} className="type-teach text-pretty"><RichText text={t} /></p>)}
      </div>
    </section>
  </main>
);
