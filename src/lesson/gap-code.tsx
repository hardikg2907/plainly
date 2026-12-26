import { Fragment } from "react";
import { Line } from "./code-above";
import { gapsIn, labelOf, straight } from "./gaps";
import { python } from "./panels/code";

export const gapId = (n: number) => `field-${n}`;

interface Props {
  code: string;
  texts: string[];
  onType: (gap: number, text: string) => void;
  /** While Python checks the answer. */
  locked: boolean;
  /** The gaps with a wrong answer. */
  wrong: boolean;
  /** The ids of the texts that belong to the gaps: the question and the result. */
  about: string;
}

/** Code to read, with a text field in each gap. */
export function GapCode({ code, texts, onType, locked, wrong, about }: Props) {
  let gap = -1;
  return (
    <pre className="code-gaps px-4 pt-2 pb-3 font-mono text-[0.9375rem] leading-[2.125rem] max-[599px]:px-3 max-[599px]:leading-[1.75rem]">
      <code>
        {code.trimEnd().split("\n").map((line, i) => (
          <Line key={i} text={line} className="min-h-[2.125rem] max-[599px]:min-h-[1.75rem]">
            {line.split("___").map((piece, k) => {
              if (k) gap += 1;
              const n = gap;
              return <Fragment key={k}>{k ? <Gap label={labelOf(code, n)} id={gapId(n)} last={n === gapsIn(code) - 1} text={texts[n] ?? ""} onType={(t) => onType(n, t)} locked={locked} wrong={wrong} about={about} /> : null}{python(piece)}</Fragment>;
            })}
          </Line>
        ))}
      </code>
    </pre>
  );
}

function Gap({ label, id, last, text, onType, locked, wrong, about }: { label: string; id: string; last: boolean; text: string; onType: (text: string) => void } & Pick<Props, "locked" | "wrong" | "about">) {
  return (
    <input id={id} data-gap="" type="text" aria-label={label} aria-describedby={about} aria-invalid={wrong} readOnly={locked} value={text} maxLength={200}
      // It has the same first width for every answer, so it gives nothing away.
      style={{ width: `calc(${Math.max(6, text.length + 1)}ch + 1rem)` }}
      autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint={last ? "go" : "next"}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
        // The browser would also send the key to the button that takes the focus.
        e.preventDefault();
        if (!e.repeat) e.currentTarget.form?.requestSubmit();
      }}
      onChange={(e) => onType(straight(e.target.value))}
      className="h-[1.875rem] max-w-full max-[599px]:h-[1.625rem] rounded-md border-2 border-primary-ink bg-primary-soft px-[0.375rem] align-middle font-mono text-[1em] leading-none text-foreground outline-none focus:outline-2 focus:outline-offset-1 focus:outline-ring aria-invalid:border-bad" />
  );
}
