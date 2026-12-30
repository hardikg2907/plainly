import { PractiseLinks } from "@/components/practise-links";
import { RichText } from "@/components/rich-text";
import { cn } from "@/lib/utils";

export interface StrongPart { name?: string; text: string }
interface Props {
  parts: StrongPart[];
  answer: string;
  /** Left out when the links would only repeat ones that follow. */
  prompt?: string;
  /** One under the other, in a narrow place. */
  stacked?: boolean;
}

/** The reader's own words next to a strong answer. Nobody ticks or grades them here. */
export function AnswerReview({ parts, answer, prompt, stacked }: Props) {
  const mine = answer.trim();
  return (
    <div className="flex flex-col gap-8">
      <div className={cn("grid gap-6", !stacked && "min-[900px]:grid-cols-[2fr_3fr] min-[900px]:gap-8")}>
        <div className="min-w-0 rounded-[0.625rem] border bg-background p-5">
          <h3 className="type-label mb-2 font-semibold text-muted-foreground">Your words</h3>
          <p className={cn("text-[1.0625rem] leading-relaxed wrap-anywhere whitespace-pre-wrap", !mine && "text-muted-foreground")}>{mine || "You wrote nothing this time."}</p>
        </div>
        <div className="rounded-[0.625rem] border border-control-border bg-background p-5">
          <h3 className="type-label mb-3 font-semibold text-muted-foreground">A strong answer</h3>
          <ul className="flex flex-col gap-3.5">
            {parts.map((part) => (
              <li key={part.text} className="text-[1.0625rem] leading-relaxed">
                {part.name ? <b className="block font-semibold">{part.name}</b> : null}
                <RichText text={part.text} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      {prompt ? (
        <section aria-label="Feedback" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <div>
            <h3 className="type-row">Get feedback in ChatGPT or Claude</h3>
            <p className="type-label text-muted-foreground">The question, the strong answer and your words go to the one that you choose.</p>
          </div>
          <PractiseLinks prompt={prompt} />
        </section>
      ) : null}
    </div>
  );
}
