import { ArrowDownIcon, CpuIcon, FilesIcon, MessageSquareIcon } from "lucide-react";
import type { ReactNode } from "react";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { ASKED, ERROR, FACT, LIMIT, QUESTIONS, READ, RULE, SECTIONS, SHORT, TITLED, TOPICS, WHOLE_PAGE } from "./chunk-deep.data";
import { Ask, Bars, Formula, Mark, Note, now, range, Ticks, wait } from "./shapes";

const count = (n: number) => n.toLocaleString("en-US");
/** These pictures have few parts, so they are drawn larger beside the words. */
const BOX = "mx-auto max-w-[32em] min-[900px]:text-[1.3em]";
/** Few parts, so a tall window can show them larger still. */
const LARGE = cn(BOX, "[@media(min-width:900px)_and_(min-height:780px)]:text-[1.5em]");
const LOW = "max-[899px]:[@media(max-height:700px)]:";

const Down = ({ ms = 0 }: { ms?: number }) => <ArrowDownIcon aria-hidden="true" strokeWidth={1.8} className={cn("sc-fade mx-auto my-[0.35em] size-[1.5em] text-muted-foreground", `${LOW}my-0 ${LOW}size-[1.1em]`)} style={wait(ms)} />;
const Model = ({ ms = 0 }: { ms?: number }) => (
  <p className="sc-fade mx-auto flex w-fit items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1em] py-[0.45em] font-semibold" style={wait(ms)}>
    <CpuIcon aria-hidden="true" className="size-[1.3em]" strokeWidth={1.8} />Embedding model
  </p>
);
/** A list of numbers, one box for each place. */
const Cells = ({ values, ms = 0, drop, strong, more }: { values: (number | string)[]; ms?: number; drop?: boolean; strong?: boolean; more?: boolean }) => (
  <span className="flex items-center gap-[0.3em]">
    {values.map((v, i) => (
      <b key={i} className={cn("grid h-[1.9em] w-[2em] place-items-center rounded-[0.25rem] border bg-card font-semibold tabular-nums", strong ? "border-foreground" : "border-control-border", drop ? "sc-drop" : "sc-fade")} style={wait(ms + i * 60)}>{v}</b>
    ))}
    {more ? <span className="sc-fade text-muted-foreground" style={wait(ms)}>…</span> : null}
  </span>
);
const Row = ({ name, children, question, className }: { name: string; children: ReactNode; question?: boolean; className?: string }) => {
  const Icon = question ? MessageSquareIcon : FilesIcon;
  return (
    <li className={cn("flex items-center justify-between gap-[0.8em]", className)}>
      <span className={cn("flex min-w-0 items-center gap-[0.45em] font-semibold", question && "text-meaning")}><Icon aria-hidden="true" strokeWidth={2} className="size-[1.05em] shrink-0" />{name}</span>
      {children}
    </li>
  );
};

/** A made-up cut into tokens, each with a short made-up list. The averages of its places are whole numbers. */
const TOKENS: [string, number[]][] = [["Opened", [2, 1, 0]], ["ear", [4, 3, 1]], ["buds", [3, 0, 2]], ["go", [5, 4, 1]], ["back", [1, 2, 1]]];
const total = (i: number) => TOKENS.reduce((s, [, v]) => s + v[i]!, 0);
const AVERAGE = TOKENS[0]![1].map((_, i) => total(i) / TOKENS.length);

export function Blur({ at }: { at: number }) {
  if (at === 0) return (
    <div className={LARGE}>
      <div className="sc-in rounded-lg border bg-card px-[1em] py-[0.6em]">
        <p className="font-semibold">Refund policy</p>
        <ul className={cn("mt-[0.3em] text-muted-foreground", `${LOW}hidden`)}>{TOPICS.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
      <Down ms={250} /><Model ms={300} /><Down ms={450} />
      <div className="flex justify-center"><Cells values={["", "", "", "", "", ""]} ms={550} more /></div>
    </div>
  );
  if (at === 3) return (
    <div className={LARGE}>
      <ul className="flex flex-wrap justify-center gap-[0.5em]">
        {TOPICS.map((t, i) => <li key={t} className="sc-in rounded-md border bg-card px-[0.6em] py-[0.2em] font-medium" style={wait(i * 100)}>{t}</li>)}
      </ul>
      <Down ms={500} />
      <p className="sc-fade mb-[0.5em] text-center font-semibold" style={wait(550)}>One vector for the whole page</p>
      <div className="flex justify-center text-[1.3em]"><Cells values={["", "", "", "", "", ""]} ms={600} drop strong more /></div>
    </div>
  );
  return (
    <div className={LARGE}>
      <ul className="mx-auto flex w-fit flex-col gap-[0.35em]">
        {TOKENS.map(([word, v], i) => (
          <li key={word} className="flex items-center gap-[1em]">
            <span className="sc-in w-[5em] rounded-md border border-dashed border-control-border bg-card px-[0.5em] py-[0.15em] text-center font-semibold" style={wait(at === 1 ? i * 100 : 0)}>{word}</span>
            <Cells values={v} ms={at === 1 ? 250 + i * 100 : 0} more />
          </li>
        ))}
        {/* Its room is there before the average comes, so the lists stand still. */}
        <li className={cn("mt-[0.3em] flex items-center gap-[1em] border-t-[1.5px] border-muted-foreground pt-[0.5em]", at !== 2 && "invisible")}>
          <span className="w-[5em] text-center font-semibold">Average</span>
          {at === 2 ? <Cells values={AVERAGE} ms={200} drop strong more /> : null}
        </li>
      </ul>
      <p {...now(at === 2)} className={cn("mt-[0.6em] min-h-[1.6em] text-center font-medium", at === 2 ? "sc-fade" : "invisible")} style={wait(700)}>
        First dimension: {TOKENS.map(([, v]) => v[0]).join(" + ")} = {total(0)}, and {total(0)} ÷ {TOKENS.length} = {AVERAGE[0]}
      </p>
    </div>
  );
}

const LISTS = ["Refunds", "Delivery", "Gift cards", "Stock"].map((name, i) => ({ name, values: [0, 1, 2, 3].map((j) => (i === j ? 4 : 0)) }));
const PAGE = [0, 1, 2, 3].map((i) => LISTS.reduce((s, l) => s + l.values[i]!, 0) / LISTS.length);
const QUESTION = LISTS[0]!.values;

/** The two lists that are compared, one under the other. */
const Pair = ({ name, values, ms = 0 }: { name: string; values: number[]; ms?: number }) => (
  <ul className="mx-auto flex w-[min(100%,19em)] flex-col gap-[0.6em]">
    <Row name="Query" question><Cells values={QUESTION} /></Row>
    <Row name={name}><Cells values={values} ms={ms} /></Row>
  </ul>
);
const Calc = ({ name, children, ms }: { name: string; children: ReactNode; ms: number }) => (
  <p className="sc-in flex flex-wrap items-baseline justify-between gap-x-[1em]" style={wait(ms)}><span className="font-medium text-muted-foreground">{name}</span><span className="font-semibold tabular-nums">{children}</span></p>
);

export function Average({ at }: { at: number }) {
  // Stands under the answer, where the two lists are in the question already.
  if (at === 4) return (
    <div className="mx-auto flex max-w-[24em] flex-col gap-[0.25em] [@media(min-width:900px)_and_(min-height:780px)]:text-[1.2em]">
      <Calc name="Dot product" ms={150}>{QUESTION[0]} × {PAGE[0]} + 0 + 0 + 0 = 4</Calc>
      <Calc name="Length of the query" ms={400}>√16 = 4</Calc>
      <Calc name="Length of the page" ms={650}>√(1 + 1 + 1 + 1) = 2</Calc>
      <Calc name="Score" ms={900}>4 ÷ (4 × 2) = 0.5</Calc>
    </div>
  );
  if (at >= 2) return (
    <div className={LARGE}>
      <Pair key={at} name={at === 2 ? "Refund chunk" : "Whole page"} values={at === 2 ? QUESTION : PAGE} ms={150} />
      <p key={`s${at}`} className="sc-in mt-[1.1em] text-center text-[1.4em] font-semibold" style={wait(450)}>Score {at === 2 ? "1" : "?"}</p>
    </div>
  );
  return (
    <div className={LARGE}>
      <ul className="mx-auto flex w-[min(100%,19em)] flex-col gap-[0.45em]">
        {LISTS.map((l, i) => (at === 0 && i > 1 ? <li key={l.name} aria-hidden="true" className="h-[1.9em]" /> : (
          <Row key={l.name} name={l.name}><Cells values={l.values} ms={(at ? Math.max(0, i - 2) : i) * 250} /></Row>
        )))}
        <li className={cn("mt-[0.3em] border-t-[1.5px] border-muted-foreground pt-[0.55em]", !at && "invisible")}>
          {at ? <ul><Row name="Whole page"><Cells values={PAGE} ms={700} drop strong /></Row></ul> : <span className="block h-[1.9em]" />}
        </li>
      </ul>
      <p {...now(at === 1)} className={cn("mt-[0.7em] text-center font-medium", at ? "sc-fade" : "invisible")} style={wait(900)}>First dimension: ({LISTS.map((l) => l.values[0]).join(" + ")}) ÷ {LISTS.length} = {PAGE[0]}</p>
    </div>
  );
}

const sections = (n: number) => `${n} ${n === 1 ? "section" : "sections"}`;
const first = SECTIONS[0]!, last = SECTIONS.at(-1)!;

/** One piece that holds `n` sections, as that many thin lines. */
const Piece = ({ n, ms }: { n: number; ms: number }) => (
  <li className="sc-in flex flex-col items-center gap-[0.5em]" style={wait(ms)}>
    <span aria-hidden="true" className="flex w-full flex-col gap-[0.16em] rounded-md border border-control-border bg-card p-[0.3em]">
      {range(n).map((i) => <i key={i} className={cn("block h-[0.3em] rounded-full", i ? "bg-foreground/35" : "bg-meaning")} />)}
    </span>
    <b className="font-semibold">{n}</b>
  </li>
);

export function Dilute({ at }: { at: number }) {
  if (at === 0) return (
    <div className={LARGE}>
      <Formula className="sc-in" say="For n topics, the score is 1 divided by the square root of n. For four topics, that is 1 divided by 2, which is 0.5.">
        <mrow><mtext>score</mtext><mo>=</mo><mfrac><mn>1</mn><msqrt><mi>n</mi></msqrt></mfrac></mrow>
      </Formula>
      <ul className="mt-[1.2em] flex flex-col gap-[0.6em]">
        {[2, 4].map((n, i) => (
          <li key={n} className="sc-in flex flex-wrap items-center justify-center gap-x-[0.9em] gap-y-[0.3em]" style={wait(300 + i * 300)}>
            <Cells values={range(4).map((k) => (k < n ? 4 / n : 0))} ms={300 + i * 300} />
            <span className="font-semibold whitespace-nowrap">1 ÷ √{n} = {(1 / Math.sqrt(n)).toFixed(n === 4 ? 1 : 2)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  if (at === 1) return (
    <div className={LARGE}>
      <p className="sc-fade mb-[0.8em] text-center font-semibold">Sections of the help pages in one chunk</p>
      <ul className="grid grid-cols-5 items-end gap-[0.8em]">{SECTIONS.map((s, i) => <Piece key={s.sections} n={s.sections} ms={150 + i * 120} />)}</ul>
      <p className="sc-fade t-small mt-[1em] flex items-center justify-center gap-[0.5em] text-muted-foreground" style={wait(800)}><i aria-hidden="true" className="block h-[0.3em] w-[2em] rounded-full bg-meaning" />The first line is the right section</p>
    </div>
  );
  if (at === 2 || at === 3) return (
    <div className={LARGE}>
      <Bars label="6.8em" room="3.2em" step={150} thick="1.7em" gap="0.7em" rows={[...(at === 3 ? [{ label: "With page title", value: TITLED, text: TITLED.toFixed(2), tone: "quiet" as const }] : []), ...SECTIONS.map((s) => ({ label: sections(s.sections), value: s.cos, text: s.cos.toFixed(2), tone: "meaning" as const }))]} />
      <Note className="mt-[1.2em]" ms={700}>Average score of {QUESTIONS} questions, with the model embeddinggemma.</Note>
    </div>
  );
  if (at === 5) return (
    <div className={LARGE}>
      <Bars label="7.5em" room="3.2em" step={400} thick="1.7em" gap="0.7em" rows={[["The right section", TITLED], ["The whole page", WHOLE_PAGE]].map(([label, value]) => ({ label: String(label), value: Number(value), text: Number(value).toFixed(2), tone: "meaning" as const }))} />
      <Note className="mt-[1.2em]" ms={900}>Average score of {QUESTIONS} questions, each chunk with its page title.</Note>
    </div>
  );
  return (
    <div className={cn(LARGE, "flex flex-col gap-[1.4em]")}>
      <p className="font-semibold">Right chunk in the top 3</p>
      {[first, last].map((s, i) => (
        <div key={s.sections}>
          <p className="mb-[0.5em] flex items-baseline justify-between"><span className="font-medium">{i ? sections(s.sections) : "The section alone"}</span><b className="text-[1.3em] leading-none font-semibold">{s.top3} of {QUESTIONS}</b></p>
          <Ticks list={range(QUESTIONS).map((k) => k < s.top3)} columns={QUESTIONS} ms={i * 500} step={30} />
        </div>
      ))}
    </div>
  );
}

const WORDS = 1000, SIZE = 200, OVERLAP = 50;
const SPOTS = 7;
const HATCH = { backgroundImage: "repeating-linear-gradient(45deg,transparent 0 3px,var(--control-border) 3px 5px)" };

export function Repeat({ at }: { at: number }) {
  const step = at ? SIZE - OVERLAP : SIZE, shown = [5, 2, SPOTS][at]!;
  const end = (i: number) => Math.min(WORDS, i * step + SIZE);
  return (
    <div className={BOX}>
      <p className="mb-[0.5em] flex flex-wrap items-baseline justify-between gap-x-[1em] font-semibold"><span>A text of {count(WORDS)} words</span><span key={at} className="sc-fade">{[`${shown} chunks`, "", `${shown} chunks`][at]}</span></p>
      <div aria-hidden="true" className="h-[0.6em] rounded-full bg-foreground/35" />
      <ol aria-label="The chunks, each with its first and last word" className="relative mt-[0.6em] flex flex-col gap-[0.25em] overflow-x-clip">
        {range(SPOTS).map((i) => {
          const on = i < shown, from = i * step, to = end(i);
          return (
            <li key={i} aria-hidden={on ? undefined : true} className={cn("h-[1.75em]", `${LOW}h-[1.45em]`)}>
              <span className={cn("sc-soft relative flex h-full overflow-hidden rounded-[0.25rem]", !on && "opacity-0")} style={{ width: `${(100 * SIZE) / WORDS}%`, transform: `translateX(${(100 * Math.min(from, WORDS - 1)) / SIZE}%)`, ...wait(i * 60) }}>
                <span className="flex h-full items-center border border-foreground bg-card" style={{ width: `${(100 * Math.max(0, to - from)) / SIZE}%` }}>
                  {/* The repeated words have a pattern too, so colour is not the only sign. */}
                  {at && i ? <i aria-hidden="true" className="h-full border-r border-foreground" style={{ ...HATCH, width: `${(100 * OVERLAP) / Math.max(1, to - from)}%` }} /> : null}
                  <b className="ml-[0.4em] text-[0.85em] font-semibold">{i + 1}</b>
                </span>
                <span className="sr-only">words {from + 1} to {to}</span>
              </span>
              {at === 1 && on ? <span className="sc-fade t-small absolute -mt-[1.6em] pl-[0.5em] font-semibold whitespace-nowrap" style={{ left: `${(100 * to) / WORDS}%`, ...wait(500) }}>ends at {to}</span> : null}
            </li>
          );
        })}
      </ol>
      <div aria-hidden="true" className="t-small mt-[0.4em] flex justify-between border-t-[1.5px] border-muted-foreground pt-[0.25em] text-muted-foreground"><span>word 1</span><span>word {count(WORDS)}</span></div>
      <p className={cn("t-small mt-[0.6em] flex items-center gap-[0.5em]", !at && "invisible")}><i aria-hidden="true" className="block h-[1em] w-[1.6em] border border-foreground" style={HATCH} />Repeated from the chunk before</p>
      <p className={cn("mt-[0.4em] font-semibold", at === 2 ? "sc-fade" : "invisible")} style={wait(600)}>{count(range(SPOTS).reduce((s, i) => s + Math.min(WORDS, i * (SIZE - OVERLAP) + SIZE) - i * (SIZE - OVERLAP), 0))} words in all chunks</p>
    </div>
  );
}

/** The long text, seen from far away. One line stands for about 100 words. */
const LINES = 30, RULE_LINE = 3;

function Long({ at }: { at: number }) {
  const stacked = useMedia(STACKED), lines = stacked ? 18 : LINES, cut = Math.round(lines * READ), rule = stacked ? 2 : RULE_LINE;
  const read = at >= 3;
  return (
    <div className={BOX}>
      <p className="mb-[0.5em] font-semibold">3,000 words: help pages, repeated</p>
      <div className="rounded-lg border bg-card px-[0.9em] py-[0.6em]">
        <ol aria-hidden="true" className={cn("flex flex-col gap-[0.32em] min-[900px]:gap-[0.36em]", `${LOW}gap-[0.2em]`)}>
          {range(lines).map((i) => (
            <li key={i}>
              {at === 2 && i === rule ? <span {...now(true)} className="sc-in t-small my-[0.2em] block"><Mark>{RULE}</Mark></span> : (
                <span className={cn("sc-soft block h-[0.22em] rounded-full", read && i >= cut ? "bg-track opacity-50" : "bg-foreground/40", i % 5 === 4 && "w-3/5")} style={wait((i - cut) * 25)} />
              )}
              {read && i === cut - 1 ? <span className="sc-fade t-small mt-[0.35em] block border-t-2 border-foreground pt-[0.15em] font-semibold" style={wait(300)}>{count(LIMIT)} tokens: read up to here</span> : null}
            </li>
          ))}
        </ol>
        {/* On a phone the whole sentence has room only while the words are about it. */}
        <p className={cn("t-small mt-[0.6em]", read && "opacity-50", at === 0 && "invisible")}>{stacked && at === 2 ? "The last sentence" : <Mark>{FACT}</Mark>}</p>
      </div>
      {read ? <p className="sc-fade t-small mt-[0.4em] text-right text-muted-foreground" style={wait(500)}>Faded: not read</p> : null}
    </div>
  );
}

/** The ways to cut, with what each one does and the point that the thought is about. */
const SPLITTERS = [
  { name: "Your own code", from: "", does: "Cuts every 1,000 characters." },
  { name: "RecursiveCharacterTextSplitter", from: "LangChain", does: "Cuts at paragraphs, lines, words, then inside a word." },
  { name: "MarkdownHeaderTextSplitter", from: "LangChain", does: "Cuts at headings." },
  { name: "SentenceSplitter", from: "LlamaIndex", does: "Tries to keep sentences whole." },
];
const MARKED = [0, 1, 1, 2, 3];
const POINTS = ["", "", "chunk_size = 512 counts characters", "strip_headers = False", "chunk_size = 1,024 counts tokens"];

export function Splitters({ at }: { at: number }) {
  return (
    <ul className="mx-auto flex max-w-[32em] flex-col gap-[0.7em] max-[899px]:gap-[0.4em]">
      {SPLITTERS.map((s, i) => {
        const on = MARKED[at] === i;
        return (
          <li key={s.name} {...now(on)} className={cn("rounded-lg border bg-card px-[0.9em] py-[0.6em] max-[899px]:py-[0.3em]", on && "border-[1.5px] border-foreground")}>
            <p className="flex flex-wrap items-baseline justify-between gap-x-[0.8em]"><b className="font-semibold break-all">{s.name}</b>{s.from ? <span className="t-small text-muted-foreground">{s.from}</span> : null}</p>
            <p className="t-small">{s.does}</p>
            {on && POINTS[at] ? <p key={at} className="sc-in t-small mt-[0.2em] font-mono"><Mark>{POINTS[at]}</Mark></p> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function Unread({ at }: { at: number }) {
  if (at === 1) return (
    <div className={cn(LARGE, "flex flex-col gap-[1.2em]")}>
      <div className="sc-in rounded-lg border bg-card px-[1em] py-[0.7em]"><p className="t-small text-muted-foreground">The last sentence of the long text</p><p className="mt-[0.2em]"><Mark>{FACT}</Mark></p></div>
      <div className="sc-in" style={wait(350)}><Ask>{ASKED}</Ask></div>
    </div>
  );
  if (at === 4) return (
    <div className={LARGE}>
      <p className="sc-in mx-auto w-fit rounded-lg border bg-card px-[1em] py-[0.5em] font-semibold">The long text, 3,000 words</p>
      <Down ms={150} /><Model ms={200} /><Down ms={350} />
      <div className="flex justify-center"><Cells values={["", "", "", "", "", ""]} ms={450} more /></div>
      <p className="sc-in mt-[1em] text-center font-semibold" style={wait(800)}>No error message</p>
    </div>
  );
  if (at === 5) return (
    <div className={LARGE}>
      <p className="sc-fade mb-[1em] font-semibold">A text of {count(SHORT.words)} words, read to the end</p>
      <Bars label="8.2em" room="3.2em" rows={[{ label: "With the last sentence", value: SHORT.with, text: SHORT.with.toFixed(2), tone: "meaning" }, { label: "Without it", value: SHORT.without, text: SHORT.without.toFixed(2), tone: "quiet" }]} />
      <Note className="mt-[1.2em]" ms={500}>Score for the query about the earbuds, with the model embeddinggemma.</Note>
    </div>
  );
  if (at === 6) return (
    <div className={cn(LARGE, "flex flex-col gap-[1em]")}>
      <p className="sc-in rounded-lg border bg-card px-[1em] py-[0.7em] font-mono">"truncate": false</p>
      <Down ms={200} />
      <div className="sc-in rounded-lg border border-bad bg-bad-soft px-[1em] py-[0.7em]" style={wait(350)}><p className="font-semibold text-bad">Error</p><p className="font-mono">{ERROR}</p></div>
    </div>
  );
  return <Long at={at} />;
}
