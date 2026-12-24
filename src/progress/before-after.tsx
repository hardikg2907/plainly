import { cn } from "@/lib/utils";
import type { Mark, MarkKind } from "@/lib/store";
import { longDay } from "./logic";
import { Parts } from "./parts";

const NAMES: Record<MarkKind, string> = { lesson: "Right after the lesson", cold: "When it came back" };

function Answer({ said, now }: { said: Mark; now?: boolean }) {
  const text = said.text.trim();
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 border-t-2 pt-3", now ? "border-foreground" : "border-border")}>
      <h3 className="text-[14px] text-muted-foreground">
        <b className="font-semibold text-foreground">{NAMES[said.kind]}</b>{`, ${longDay(said.day)}`}
      </h3>
      <p className={cn("font-serif text-[18px] leading-relaxed break-words whitespace-pre-wrap", !now && "text-muted-foreground", !text && "italic")}>{text || "Nothing written this time."}</p>
      <p className="mt-1 text-[14px]"><Parts got={said.got} of={said.of} />{said.kind === "lesson" ? <span className="text-muted-foreground">, not counted</span> : null}</p>
    </div>
  );
}

/** Then and now: the oldest and the newest answer next to each other, and the ones between them on request. */
export function BeforeAfter({ answers }: { answers: Mark[] }) {
  const first = answers[0], last = answers.at(-1);
  if (!first || !last) return <p className="text-muted-foreground">You have not answered this question yet.</p>;
  if (first === last) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <Answer said={first} />
        <p className="text-[14px] text-muted-foreground">Your next answer will stand next to this one.</p>
      </div>
    );
  }
  const more = last.got - first.got;
  const between = answers.slice(1, -1);
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-6 min-[700px]:grid-cols-[2fr_3fr] min-[700px]:gap-10">
        <Answer said={first} />
        <Answer said={last} now />
      </div>
      {more > 0 ? <p className="font-serif text-[19px]">You said {more} more {more === 1 ? "part" : "parts"} than the first time.</p> : null}
      {between.length ? (
        <details>
          <summary className="w-fit text-[14px] text-muted-foreground underline underline-offset-4">Show the {between.length === 1 ? "answer" : `${between.length} answers`} in between</summary>
          <div className="mt-4 flex max-w-xl flex-col gap-6">{between.map((s, i) => <Answer key={i} said={s} />)}</div>
        </details>
      ) : null}
    </div>
  );
}
