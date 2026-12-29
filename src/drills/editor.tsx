import { type KeyboardEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface Props { value: string; onChange: (code: string) => void; onRun: () => void; badLine: number | null; /** The keys that run the code, where the page does not say it elsewhere. */ run?: string; /** What these keys do. */ runs?: string; /** Names the box when other code stands on it. */ label?: string }

/** Types like the reader does, so undo in the browser keeps working. */
function type(el: HTMLTextAreaElement, text: string) {
  if (typeof document.execCommand === "function" && document.execCommand(text ? "insertText" : "delete", false, text)) return;
  el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Replaces whole lines, and keeps them selected when there was a selection. */
function shift(el: HTMLTextAreaElement, out: boolean) {
  const { value, selectionStart: a, selectionEnd: b } = el;
  const from = value.lastIndexOf("\n", a - 1) + 1;
  // A selection that ends at the start of a line does not include that line.
  const end = value.indexOf("\n", b > a && value[b - 1] === "\n" ? b - 1 : b);
  const to = end === -1 ? value.length : end;
  const old = value.slice(from, to);
  const next = old.split("\n").map((l) => (out ? l.replace(/^ {1,4}/, "") : l ? `    ${l}` : l)).join("\n");
  if (next === old) return;
  el.setSelectionRange(from, to);
  type(el, next);
  if (a === b) { const at = Math.max(from, a + next.length - old.length); el.setSelectionRange(at, at); }
  else el.setSelectionRange(from, from + next.length);
}

export function Editor({ value, onChange, onRun, badLine, run, runs = "runs the tests", label }: Props) {
  const leaving = useRef(false);
  const [free, setFree] = useState(false);
  const setLeaving = (on: boolean) => { leaving.current = on; setFree(on); };
  const lines = value.split("\n");

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    if (e.key === "Escape") return setLeaving(true);
    if (e.key === "Tab") {
      if (leaving.current) return;
      e.preventDefault();
      if (e.shiftKey || el.selectionStart !== el.selectionEnd) shift(el, e.shiftKey);
      else type(el, "    ");
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onRun();
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const line = el.value.slice(el.value.lastIndexOf("\n", el.selectionStart - 1) + 1, el.selectionStart);
      type(el, `\n${/^ */.exec(line)![0]}${/:\s*(#.*)?$/.test(line) ? "    " : ""}`);
    }
    if (e.key !== "Shift") setLeaving(false);
  };

  return (
    <div>
      <div className={cn("border border-control-border bg-background focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-ring", label ? "rounded-b-[0.625rem] max-[899px]:rounded-[0.625rem]" : "rounded-[0.625rem]")}>
        {label ? <p className="type-small px-4 pt-2.5 font-semibold max-[599px]:px-3">{label}</p> : null}
        {/* It stays in view above a long code, so a reader with a keyboard always sees the way out. On a phone it would cover the code. */}
        <p id="keys" className="rounded-t-[0.625rem] border-b bg-background px-4 pt-1.5 pb-1 type-small text-muted-foreground max-[599px]:px-3 min-[600px]:sticky min-[600px]:top-0 min-[600px]:z-1">{run ? `${run} ${runs}. ` : null}<span aria-live="polite">{free ? "Now press Tab to leave the code." : "Tab indents. Escape and then Tab leaves the code."}</span></p>
        <div className="flex pt-1.5 pb-3 font-mono text-sm leading-6">
        <div aria-hidden="true" className="w-10 shrink-0 text-right text-muted-foreground select-none">
          {lines.map((_, i) => <div key={i} className={cn("pr-3", badLine === i + 1 && "bg-bad-soft font-semibold text-bad")}>{i + 1}</div>)}
        </div>
        <textarea data-keeps-escape="" aria-label="Your Python code" aria-describedby="keys" spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" rows={Math.max(12, lines.length)} maxLength={20_000}
          className="min-w-0 flex-1 resize-none overflow-x-auto overflow-y-hidden bg-transparent pr-3 whitespace-pre outline-none"
          value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} onBlur={() => setLeaving(false)} />
        </div>
      </div>
    </div>
  );
}
