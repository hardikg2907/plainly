import { CodeIcon, CpuIcon, FilesIcon, PenLineIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ANSWER, ASKED, BY_RULE, CODES, COUNTED, E781, MODEL, PARCEL, PER_WORD, QUESTION, ROOM, RULE, RULES, WINDOW } from "./rag-deep.data";
import { BASE, USE } from "./rag-base";
import { Ask, Bars, Frame, Mark, Note, now, Paper, range, Reply, Say, Ticks, wait } from "./shapes";

const count = (n: number) => n.toLocaleString("en-US");
/** These pictures have few parts, so they are drawn larger beside the words. */
const WIDE = "min-[900px]:text-[1.2em]";
const COLUMN = cn("mx-auto flex max-w-[30em] flex-col gap-[1em] max-[899px]:gap-[0.6em]", WIDE);
const Down = ({ className }: { className?: string }) => <div aria-hidden="true" className={cn("sc-fade mx-auto h-[1em] w-[1.5px] bg-muted-foreground max-[899px]:h-[0.5em]", className)} />;
/** Text that the model keeps from its training: it is there, but not all of it can be read. */
const Faint = ({ lines, className }: { lines: number[][]; className?: string }) => (
  <span aria-hidden="true" className={cn("flex flex-col gap-[0.55em]", className)}>
    {lines.map((line, i) => <span key={i} className="flex gap-[0.4em]">{line.map((w, k) => <i key={k} className="block h-[0.3em] rounded-full bg-muted-foreground/45" style={{ width: `${Math.abs(w)}%`, visibility: w < 0 ? "hidden" : undefined }} />)}</span>)}
  </span>
);
const MEMORY = [[34, 22, -12, 24], [20, -18, 36, 14], [42, 12, -10, 20]];
const POLICY = <>Opened headphones and earbuds have a shorter window of <Mark>14 days</Mark>.</>;

export function Places({ at }: { at: number }) {
  return (
    <div className={COLUMN}>
      <div {...now(at !== 1)}>
        <Frame id="model" name="Inside the model">
          {at < 2 ? <Faint lines={MEMORY} /> : null}
          {at === 2 ? (
            <div key="trained">
              <ul aria-hidden="true" className="flex gap-[0.6em]">
                {["Refund policy", "Shipping costs", "Gift cards"].map((t, i) => (
                  <li key={t} className="sc-drop flex-1 rounded-md border border-dashed border-control-border px-[0.5em] py-[0.35em] text-muted-foreground" style={wait(i * 120)}><span className="t-small block">{t}</span><Faint lines={[[90], [-20, 60]]} className="mt-[0.3em]" /></li>
                ))}
              </ul>
              <Note className="mt-[0.7em]" ms={500}>Fine-tuning study: Gekhman and others, 2024</Note>
            </div>
          ) : null}
          {at === 3 ? (
            <div key="source" className="sc-fade">
              <p className="text-muted-foreground">… shops give 30 days … some give 14 … or 60 days …</p>
              <p className="mt-[0.4em] font-semibold">Source: ?</p>
            </div>
          ) : null}
        </Frame>
      </div>
      <div {...now(at === 1)} className={cn((at === 0 || at === 2) && "invisible", at === 2 && "max-[899px]:hidden")}>
        <Frame id="prompt" className="bg-card">
          <p className={cn("t-small mb-[0.6em] text-muted-foreground", at === 3 && "max-[899px]:hidden")}>{BASE} {USE}</p>
          <Paper tag={at === 3 ? "Source: help page" : undefined} title="Refund policy" className={at === 1 ? "sc-in" : undefined}>{POLICY}</Paper>
        </Frame>
      </div>
    </div>
  );
}

const share = (tokens: number) => `${(100 * tokens) / WINDOW}%`;
const PART = {
  rules: "bg-foreground text-background",
  question: "bg-foreground/45",
  answer: "border-l-2 border-dashed border-foreground bg-track",
  page: "border border-meaning bg-meaning-soft",
};
/** An example to add up. The question after it has other sizes. */
const PAGES = [{ size: 300, name: "best" }, { size: 350, name: "second" }, { size: 200, name: "third" }, { size: 60, name: "fourth" }];

const Piece = ({ n, size, className }: { n: number; size: number; className?: string }) => (
  <span data-flip={`page-${n}`} data-wait={n * 250} className={cn("sc-fade flex h-full items-center justify-center overflow-hidden rounded-[2px] font-semibold", PART.page, className)} style={{ width: share(size), ...wait(n * 120) }}>{PAGES[n]!.size}</span>
);

const Key = ({ part, name, value }: { part: keyof typeof PART; name: string; value?: number }) => (
  <li className="flex items-center gap-[0.4em] whitespace-nowrap">
    <i aria-hidden="true" className={cn("block size-[0.85em] rounded-[2px]", PART[part], part === "answer" && "border")} />{name}{value === undefined ? null : <b className="sc-fade font-semibold">{value}</b>}
  </li>
);

const TERMS: [string, number][] = [["pages", ROOM], ["window", WINDOW], ["system prompt", RULES], ["question", QUESTION], ["answer", ANSWER]];
/** Each number stands under its name, so the formula is the calculation that the reader did. */
function Calculation() {
  return (
    <p aria-label={`pages = window − system prompt − question − answer. ${ROOM} = ${count(WINDOW)} − ${RULES} − ${QUESTION} − ${ANSWER}.`} className="sc-in flex items-start justify-center gap-[0.45em] text-center text-[1.35em] max-[899px]:text-[1em]" style={wait(150)}>
      {TERMS.map(([name, value], i) => (
        <span aria-hidden="true" key={name} className="contents">
          {i ? <span className="mt-[1.5em] text-muted-foreground">{i === 1 ? "=" : "−"}</span> : null}
          <span className="flex flex-col items-center"><span className="t-small">{name}</span><b className="sc-fade text-[1.35em] font-semibold max-[899px]:text-[1.2em]" style={wait(350 + i * 150)}>{count(value)}</b></span>
        </span>
      ))}
    </p>
  );
}

export function Room({ at }: { at: number }) {
  const inside = at >= 5 ? 2 : 0;
  return (
    <div className={cn("mx-auto max-w-[34em]", WIDE)}>
      <p className="mb-[0.4em] flex justify-between gap-4 font-medium"><span>Context window</span>{at ? <span className="sc-fade">{count(WINDOW)} tokens</span> : null}</p>
      <div {...now(at < 4)} className="flex h-[3.4em] overflow-hidden rounded-md border-[1.5px] border-muted-foreground bg-card">
        <span className={cn("sc-bar h-full shrink-0", PART.rules)} style={{ width: share(RULES) }} />
        <span className={cn("sc-bar h-full shrink-0", PART.question)} style={{ width: share(QUESTION), ...wait(150) }} />
        <span className="relative flex h-full shrink-0 items-stretch py-[2px]" style={{ width: share(ROOM) }}>
          {PAGES.slice(0, inside).map((p, i) => <span key={p.name} className="contents"><Piece n={i} size={(p.size * WINDOW) / ROOM} /></span>)}
          {at === 2 || at === 3 ? <b key={at} className="sc-fade absolute inset-0 flex items-center justify-center text-[1.5em] font-semibold">{at === 2 ? "?" : `${ROOM} for pages`}</b> : null}
        </span>
        <span className={cn("flex h-full shrink-0 items-center justify-center font-semibold", PART.answer)} style={{ width: share(ANSWER) }}>
          {at === 2 ? <span className="sc-fade t-small">kept free</span> : null}
        </span>
      </div>
      <ul className="mt-[0.7em] flex flex-wrap gap-x-[1.2em] gap-y-[0.2em]">
        <Key part="rules" name="system prompt" value={at ? RULES : undefined} />
        <Key part="question" name="question" value={at ? QUESTION : undefined} />
        <Key part="answer" name="answer" value={at >= 2 ? ANSWER : undefined} />
        {at >= 4 ? <Key part="page" name="pages" /> : null}
      </ul>
      {/* One height for all beats, so the strip stands still. */}
      <div {...now(at >= 3)} className="mt-[1.4em] min-h-[11em] max-[899px]:mt-[0.8em] max-[899px]:min-h-[9.5em]">
        {at === 3 ? <Calculation /> : null}
        {at >= 4 ? (
          <ul aria-label="Pages, the best one first" className="flex flex-col gap-[0.4em]">
            {PAGES.map((p, i) => i < inside ? null : (
              <li key={p.name} className="flex h-[1.9em] items-center gap-[0.7em]">
                {/* The same width as in the strip, so a page can travel there. */}
                <Piece n={i} size={p.size} />
                {at === 5 && i === 2 ? <Say tone="bad" ms={700} className="whitespace-nowrap">does not fit</Say>
                  : at === 5 ? <span className="sc-fade t-small text-muted-foreground" style={wait(800)}>not looked at</span>
                  : <span className="t-small whitespace-nowrap text-muted-foreground">{p.name} page</span>}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

const COUNTERS = [["OpenAI models", "tiktoken"], ["Claude models", "Token counting API"]] as const;
export function Count({ at }: { at: number }) {
  if (at === 2) return (
    <div key="tools" className={COLUMN}>
      <p className="t-title">Count the tokens with</p>
      {COUNTERS.map(([models, tool], i) => (
        <p key={tool} className="sc-in flex justify-between gap-[1em] rounded-lg border bg-card px-[1em] py-[0.6em]" style={wait(i * 250)}><span>{models}</span><b className="font-semibold">{tool}</b></p>
      ))}
    </div>
  );
  const most = at ? PER_WORD.codes : COUNTED;
  const rows = at
    ? [{ id: "plain", label: "Plain pages", value: PER_WORD.plain / most, text: PER_WORD.plain.toFixed(1), tone: "quiet" as const }, { id: "codes", label: "Pages with codes", value: 1, text: PER_WORD.codes.toFixed(1) }]
    : [{ id: "rule", label: "By the rule", value: BY_RULE / most, text: count(BY_RULE), tone: "quiet" as const }, { id: "model", label: "The model counts", value: 1, text: count(COUNTED) }];
  return (
    <div key={at} className={cn("mx-auto max-w-[34em]", WIDE)}>
      <p className="t-title">{at ? "Tokens for each word" : "Tokens of all 40 pages"}</p>
      <Bars label="7em" room="3.6em" thick="2.2em" gap="1.2em" step={400} rows={rows} />
      <Note className="mt-[1.2em]" ms={700}>Counted by the model {MODEL}.</Note>
    </div>
  );
}

const CODE_FROM = ASKED - CODES;
/** One mark for each question. A code question is filled and has an E, so colour is not the only sign. */
function Asked({ answered }: { answered?: boolean }) {
  return (
    <ul aria-hidden="true" className={cn("grid grid-cols-10 gap-[0.35em]", answered && "min-[900px]:grid-cols-[repeat(19,minmax(0,1fr))]")}>
      {range(ASKED).map((i) => (
        <li key={i} className={cn("sc-in grid h-[2em] place-items-center rounded-[0.3em] border font-semibold", i < CODE_FROM ? "border-control-border bg-card" : "border-foreground bg-foreground text-background")} style={wait(i * 20)}>
          {answered ? <PenLineIcon className="size-[1em]" strokeWidth={2} /> : <span className="t-small">{i < CODE_FROM ? "?" : "E"}</span>}
        </li>
      ))}
    </ul>
  );
}

const Legend = ({ filled, sign, children }: { filled?: boolean; sign: ReactNode; children: ReactNode }) => (
  <li className="flex items-center gap-[0.55em]">
    <i aria-hidden="true" className={cn("grid size-[1.5em] place-items-center rounded-[0.3em] border font-semibold not-italic", filled ? "border-foreground bg-foreground text-background" : "border-control-border bg-card")}><span className="t-small">{sign}</span></i>
    <span>{children}</span>
  </li>
);

export function Marks({ at }: { at: number }) {
  if (at === 2) return (
    <div key="pages" className={cn("mx-auto flex max-w-[28em] flex-col gap-[1.2em]", WIDE)}>
      {[false, true].map((ok) => (
        <div key={String(ok)}>
          <p className="mb-[0.4em] font-semibold">{ok ? "With the right page" : "Without the page"}</p>
          <Ticks list={range(CODES).map(() => ok)} columns={12} ms={ok ? 700 : 0} step={20} />
          <Say tone={ok ? "ok" : "bad"} ms={ok ? 1100 : 400} className="mt-[0.5em]">{ok ? `${CODES} right` : `${CODES} invented meanings`}</Say>
        </div>
      ))}
    </div>
  );
  return (
    <div key={at} className={cn("mx-auto max-w-[28em]", WIDE)}>
      <p className="t-title">{at ? `${ASKED} answers without a page` : `${ASKED} questions`}</p>
      <Asked answered={at === 1} />
      <ul className="mt-[1em] flex flex-col gap-[0.4em]">
        {at ? (
          <>
            <Legend sign={<PenLineIcon className="size-[1em]" strokeWidth={2} />}>In {ASKED} of {ASKED}, the model wrote an answer</Legend>
            <Legend sign={<PenLineIcon className="size-[1em]" strokeWidth={2} />} filled>{CODES} of them answer a question about an error code</Legend>
            <li className="font-semibold">0 said that the model does not know</li>
          </>
        ) : (
          <>
            <Legend sign="?">{CODE_FROM} in everyday words</Legend>
            <Legend sign="E" filled>{CODES} about an error code</Legend>
          </>
        )}
      </ul>
    </div>
  );
}

const Prompt = ({ children, use }: { children: ReactNode; use?: boolean }) => <Frame id="prompt" className="bg-card"><div className="flex flex-col gap-[0.6em]"><p className="t-small text-muted-foreground">{BASE}{use ? ` ${USE}` : null}</p>{children}</div></Frame>;
const Box = ({ code, name }: { code?: boolean; name: string }) => {
  const Icon = code ? CodeIcon : CpuIcon;
  return <p className="sc-fade mx-auto flex w-fit items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1em] py-[0.45em] font-semibold"><Icon aria-hidden="true" strokeWidth={1.8} className="size-[1.2em]" />{name}</p>;
};

export function Bare({ at }: { at: number }) {
  if (at === 0) return (
    <div key="empty" className={COLUMN}>
      <Prompt>
        <p className="sc-fade grid h-[6em] place-items-center rounded-lg border border-dashed border-control-border text-muted-foreground">no page</p>
        <Ask>{E781.question}</Ask>
      </Prompt>
    </div>
  );
  if (at === 1) return (
    <div key="wrong" className={COLUMN}>
      <div><Say tone="bad">The answer without a page</Say><Reply tone="bad" className="sc-in mt-[0.4em]">{E781.answer}</Reply></div>
      <div className="sc-in" style={wait(500)}><Paper tag="Your help page"><Mark>{E781.line}</Mark></Paper></div>
    </div>
  );
  if (at === 4) return (
    <div key="score" className={COLUMN}>
      <Paper tag="Best page of the search"><Say tone="bad" ms={300}>score under your limit</Say></Paper>
      <Down />
      <Box code name="Your code" />
      <Down />
      <Reply className="sc-in mx-auto">I don’t know. A person will help you.</Reply>
    </div>
  );
  const code = at === 3;
  return (
    <div key={at} className={COLUMN}>
      {code ? <Ask>{E781.question}</Ask> : <Prompt><Ask>{E781.question}</Ask></Prompt>}
      <Down />
      <Box code={code} name={code ? "Your code" : "Model"} />
      <Down />
      <Reply className="sc-in mx-auto" tone={code ? undefined : "bad"}>{code ? "I don’t know. A person will help you." : <><span className="max-[899px]:hidden">{E781.answer}</span><span className="min-[900px]:hidden">{E781.answer.split(",")[0]} …</span></>}</Reply>
    </div>
  );
}

const Line = ({ children }: { children: ReactNode }) => <p className="border-l-2 border-muted-foreground pl-[0.7em]">{children}</p>;
/** Marks the words of a text that a sentence of the answer took. */
function marked(text: string, words: string[]) {
  return text.split(new RegExp(`(${words.join("|")})`)).map((t, i) => (i % 2 ? <Mark key={i}>{t}</Mark> : t));
}

export function Parcel({ at }: { at: number }) {
  const [one, larger, pickup] = RULE as [string, string, string];
  const answer = (
    <Reply className="sc-in">
      {at === 3 ? marked(PARCEL.right, ["30 kg"]) : PARCEL.right}, {PARCEL.wrong}
    </Reply>
  );
  const page = <Paper title={PARCEL.title} className="sc-in"><p>{one} {larger}</p><p className="mt-[0.4em]">{pickup}</p></Paper>;
  if (at === 0) return (
    <div key="page" className={COLUMN}><Prompt use>{page}<Ask>{PARCEL.question}</Ask></Prompt></div>
  );
  if (at === 1 || at === 2) return (
    <div key="halves" className={COLUMN}>
      <div {...now(at === 1)} className="flex flex-col gap-[0.5em]">
        <Say tone="ok" ms={200}>Right half</Say>
        <Reply tone="ok" className="sc-in">{PARCEL.right},</Reply>
      </div>
      <div {...now(at === 2)} className="flex flex-col gap-[0.5em]">
        <Say tone="bad" ms={600}>False half</Say>
        <Reply tone="bad" className="sc-in">{at === 2 ? marked(PARCEL.wrong, ["10 kg", "freight"]) : PARCEL.wrong}</Reply>
        {at === 2 ? (
          <div className="sc-fade flex flex-col gap-[0.5em]" style={wait(300)}>
            <Line>{marked(pickup, ["pickup point", "10 kg"])}</Line>
            <Line>{marked(larger, ["larger parcel", "freight"])}</Line>
          </div>
        ) : null}
      </div>
    </div>
  );
  if (at === 3) return (
    <div key="script" className={COLUMN}>
      {answer}
      <Down />
      <Box code name="Script: is “30 kg” there?" />
      <Down />
      <p className="mx-auto w-fit"><Say tone="ok" ms={500}>“right”, says the script</Say></p>
    </div>
  );
  return (
    <div key="source" className={COLUMN}>
      {answer}
      <p className="sc-fade flex items-center gap-[0.45em] font-semibold" style={wait(250)}><FilesIcon aria-hidden="true" strokeWidth={1.8} className="size-[1.1em]" />Source: {PARCEL.title}</p>
      {page}
    </div>
  );
}
