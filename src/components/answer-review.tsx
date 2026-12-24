import { PractiseLinks } from "@/components/practise-links";
import { RichText } from "@/components/rich-text";
import { cn } from "@/lib/utils";

export interface StrongPart { name?: string; text: string }
interface Props {
  parts: StrongPart[];
  answer: string;
  /** Left out when the links would only repeat ones that follow. */
  prompt?: string;
}

/** The reader's own words next to a strong answer. Nobody ticks or grades them here. */
export function AnswerReview({ parts, answer, prompt }: Props) {
  const mine = answer.trim();
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-8 min-[900px]:grid-cols-[2fr_3fr] min-[900px]:gap-12">
        <div>
          <h3 className="mb-2 border-t-2 border-border pt-2 text-[14px] font-semibold text-muted-foreground">Your words</h3>
          <p className={cn("font-serif text-[18px] leading-relaxed break-words whitespace-pre-wrap", !mine && "text-muted-foreground italic")}>{mine || "You wrote nothing this time."}</p>
        </div>
        <div>
          <h3 className="mb-2 border-t-2 border-foreground pt-2 text-[14px] font-semibold text-muted-foreground">A strong answer</h3>
          <ul className="flex flex-col gap-3">
            {parts.map((part) => (
              <li key={part.text} className="font-serif text-[18px] leading-relaxed">
                {part.name ? <b className="font-semibold">{part.name}. </b> : null}
                <RichText text={part.text} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      {prompt ? (
        <section aria-label="Feedback">
          <h3 className="font-semibold">Get feedback in ChatGPT or Claude</h3>
          <p className="mb-3 text-muted-foreground">The question, the strong answer and your words go to the one that you choose.</p>
          <PractiseLinks prompt={prompt} />
        </section>
      ) : null}
    </div>
  );
}
