import { type CSSProperties, Fragment, useLayoutEffect, useRef } from "react";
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

/** Code to read, with a text field in each gap. A long line scrolls inside the code. On a phone it goes on under itself, with a deeper indent. */
export function GapCode({ code, texts, onType, locked, wrong, about }: Props) {
  let gap = -1;
  return (
    <pre className="code-gaps overflow-x-auto rounded-[0.625rem] border bg-background py-3 font-mono text-[0.9375rem] leading-[2.125rem] max-[599px]:leading-[1.75rem]">
      <code className="block w-max min-w-full px-4 max-[599px]:w-auto max-[599px]:px-3">
        {code.trimEnd().split("\n").map((line, i) => (
          <span key={i} className="block min-h-[2.125rem] max-[599px]:min-h-[1.75rem] max-[599px]:pl-(--deep) max-[599px]:-indent-(--deep) max-[599px]:wrap-anywhere max-[599px]:whitespace-pre-wrap" style={{ "--deep": `${line.search(/\S|$/) + 2}ch` } as CSSProperties}>
            {line.split("___").map((piece, k) => {
              if (k) gap += 1;
              const n = gap;
              return <Fragment key={k}>{k ? <Gap label={labelOf(code, n)} id={gapId(n)} last={n === gapsIn(code) - 1} text={texts[n] ?? ""} onType={(t) => onType(n, t)} locked={locked} wrong={wrong} about={about} /> : null}{python(piece)}</Fragment>;
            })}
          </span>
        ))}
      </code>
    </pre>
  );
}

function Gap({ label, id, last, text, onType, locked, wrong, about }: { label: string; id: string; last: boolean; text: string; onType: (text: string) => void } & Pick<Props, "locked" | "wrong" | "about">) {
  const field = useRef<HTMLInputElement>(null);
  // The field grows to the right, so the line follows its end on a narrow screen.
  useLayoutEffect(() => {
    const el = field.current!, box = el.closest("pre")!, over = el.getBoundingClientRect().right + 6 - box.getBoundingClientRect().right;
    if (over > 0) box.scrollLeft += over;
  }, [text.length]);
  return (
    <input ref={field} id={id} data-gap="" type="text" aria-label={label} aria-describedby={about} aria-invalid={wrong} readOnly={locked} value={text} maxLength={200}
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
