import { RichText } from "@/components/rich-text";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export interface StrongPart { name?: string; text: string }
export interface Reviewed {
  answer: string;
  /** Indexes of the parts that this answer contains. */
  ticks: number[];
  onTicks: (ticks: number[]) => void;
}
interface Props extends Reviewed {
  parts: StrongPart[];
  /** The answer from the start, ticked in its own column. */
  start?: Reviewed;
}

const toggle = (list: number[], i: number) => (list.includes(i) ? list.filter((x) => x !== i) : [...list, i].sort((a, b) => a - b));

function Said({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h3 className="mb-1 text-[14px] font-semibold text-muted-foreground">{title}</h3>
      <p className={cn("font-serif text-[17px] leading-relaxed break-words whitespace-pre-wrap", !text.trim() && "text-muted-foreground")}>{text.trim() || "You wrote nothing this time."}</p>
    </div>
  );
}

/** The reader's own words next to the parts of a strong answer. The reader decides what they said. */
export function AnswerReview({ parts, answer, ticks, onTicks, start }: Props) {
  const columns = [{ label: "Now", ticks, onTicks }, ...(start ? [{ label: "Start", ticks: start.ticks, onTicks: start.onTicks }] : [])];
  return (
    <div className="grid gap-8 min-[900px]:grid-cols-[2fr_3fr] min-[900px]:gap-12">
      <div className="flex flex-col gap-6">
        <Said title={start ? "Your answer now" : "Your answer"} text={answer} />
        {start ? <Said title="Your answer at the start" text={start.answer} /> : null}
      </div>
      <fieldset>
        <legend className="mb-2 text-[14px] font-semibold text-muted-foreground">A strong answer has {parts.length} parts. Tick the ones you said.</legend>
        {start ? (
          <div aria-hidden="true" className="flex justify-end gap-3 text-[14px] text-muted-foreground">
            {columns.map((c) => <span key={c.label} className="w-11 text-center">{c.label}</span>)}
          </div>
        ) : null}
        <ul className="divide-y">
          {parts.map((part, i) => (
            <li key={part.text} className={cn("flex gap-3 py-3", !start && "flex-row-reverse")}>
              <p className="flex-1 font-serif text-[17px] leading-normal" id={`part-${i}`}>
                {part.name ? <b className="font-semibold">{part.name}. </b> : null}
                <RichText text={part.text} />
              </p>
              {columns.map((c) => (
                <label key={c.label} className={cn("flex shrink-0 cursor-pointer justify-center pt-1", start && "w-11")}>
                  <Checkbox checked={c.ticks.includes(i)} onCheckedChange={() => c.onTicks(toggle(c.ticks, i))} aria-describedby={`part-${i}`} aria-label={`${start ? `${c.label === "Now" ? "Said now" : "Said at the start"}: ` : "I said: "}${part.name ?? part.text}`} />
                </label>
              ))}
            </li>
          ))}
        </ul>
      </fieldset>
    </div>
  );
}
