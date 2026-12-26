import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Bars, Frame, Note, now, Say, Title, wait } from "./shapes";
import { BE, CHIPS, EARBUDZ, LAMP, LAMP_TOKENS, LONG, MESSAGE, ROWS, RUNE, type Round, SHORT, TOY, VOCABULARY, WORD_BYTES } from "./tokens.data";

export const WIDE = "min-[900px]:text-[1.2em]";
export const count = (x: number) => x.toLocaleString("en-US");

/** A space inside a token. It looks like this in every picture, so a reader sees it and can't take it for room between two boxes. */
export const Space = ({ on }: { on?: boolean }) => (
  <span role="img" aria-label="space " className={cn("mr-[0.12em] inline-block h-[0.5em] w-[0.65em] border-x-[1.5px] border-b-[1.5px]", on ? "border-foreground" : "border-muted-foreground")} />
);
/** Text as the model has it: each space and line break shows. */
export const Text = ({ t, on }: { t: string; on?: boolean }) => (
  <>{t.split(/([ \n])/).map((part, i) => (part === " " ? <Space key={i} on={on} /> : part === "\n" ? <span key={i} aria-label="line break" className="text-muted-foreground">↵</span> : <Fragment key={i}>{part}</Fragment>))}</>
);

const BOX = "rounded-md border bg-card px-[0.45em] py-[0.15em] font-medium whitespace-nowrap";
const LIT = "border-[1.5px] border-foreground bg-accent font-semibold";

/** One token, or one part of a word, with its ID under it when it has one. */
export const Tok = ({ t, id, on, quiet, flip, className, children }: { t?: string; id?: ReactNode; on?: boolean; quiet?: boolean; flip?: string; className?: string; children?: ReactNode }) => (
  <span data-flip={flip} className={cn("inline-flex flex-col items-center gap-[0.15em]", quiet && "opacity-45", className)}>
    <span className={cn(BOX, on && LIT)}>{children ?? <Text t={t!} on={on} />}</span>
    {id === undefined ? null : <span className={cn("t-small tabular-nums", on ? "font-semibold" : "text-muted-foreground")}>{id}</span>}
  </span>
);
export const Row = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("flex flex-wrap items-start justify-center gap-[0.35em]", className)}>{children}</div>;
export const Down = ({ className }: { className?: string }) => <ArrowDownIcon aria-hidden="true" className={cn("mx-auto size-[1.2em] shrink-0 text-muted-foreground", className)} />;
export const Card = ({ title, children, className, ms }: { title?: ReactNode; children: ReactNode; className?: string; ms?: number }) => (
  <div className={cn("rounded-lg border bg-card px-[0.8em] py-[0.55em]", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    {title ? <p className="t-small mb-[0.3em] text-muted-foreground">{title}</p> : null}
    {children}
  </div>
);

const Model = ({ children, className }: { children?: ReactNode; className?: string }) => <Frame id="model" className={cn("text-center [&>p]:justify-center", className)}>{children}</Frame>;
const Tokenizer = ({ children, className }: { children?: ReactNode; className?: string }) => <Frame name="Tokenizer" className={cn("sc-fade !pb-[0.5em] text-center [&>p]:mb-0 [&>p]:justify-center", className)}>{children}</Frame>;

/** The list of the model, around the entry of “lamp” with its space. */
const Vocabulary = ({ lit, space }: { lit: boolean; space: boolean }) => (
  <Card title="Vocabulary" className="min-w-[12em]">
    <p className="leading-none text-muted-foreground">⋮</p>
    <ul className="flex flex-col gap-[0.15em] py-[0.2em]">
      {ROWS.map((r, i) => {
        const hit = lit && r.id === LAMP.id;
        return (
          <li key={r.id} className={cn("sc-fade flex gap-[0.9em] rounded border border-transparent px-[0.35em]", hit && LIT)} style={wait(i * 90)}>
            <span className="tabular-nums">{r.id}</span>
            {hit && space ? <span><span className="mr-[0.25em] rounded-[0.15em] border-[1.5px] border-foreground bg-card px-[0.15em]"><Space on /></span>{r.t.trim()}</span> : <span><Text t={r.t} on={hit} /></span>}
          </li>
        );
      })}
    </ul>
    <p className="leading-none text-muted-foreground">⋮</p>
    <p className="t-small mt-[0.4em] border-t pt-[0.3em] font-semibold">{count(VOCABULARY.qwen.entries)} entries</p>
  </Card>
);

const NumberRow = ({ children }: { children: ReactNode }) => <div className="flex min-h-[2.6em] items-center justify-center gap-[0.5em]">{children}</div>;

export function Tknums({ at }: { at: number }) {
  if (at >= 2 && at <= 4) {
    return (
      <div className={cn("mx-auto flex max-w-[30em] items-center justify-center gap-[1em]", WIDE)}>
        <Vocabulary lit={at >= 3} space={at === 4} />
        <div className="flex flex-col items-center gap-[0.8em]">
          <Model className="min-w-[7em]"><span aria-hidden="true" className="text-[1.3em] tracking-[0.3em] text-muted-foreground">×+</span></Model>
          <p className="t-small flex items-center gap-[0.4em] font-semibold"><Space on />is a space</p>
        </div>
      </div>
    );
  }
  const words = ["Your", "lamp", "will"];
  const tokens = SHORT.map((s) => <Tok key={s.id} flip={`t-${s.id}`} t={s.t} id={at >= 7 ? undefined : <span data-flip={`id-${s.id}`} className="inline-block">{s.id}</span>} quiet={at >= 7} />);
  const inside = at >= 7;
  return (
    <div className={cn("mx-auto flex max-w-[24em] flex-col gap-[0.5em]", WIDE)}>
      {/* The message. */}
      <div {...now(at <= 1)} className="flex min-h-[2.4em] flex-col justify-end">
        {at === 0 ? <p className="text-center font-medium">Your lamp will <Tok t="be" on className="sc-in align-middle" /></p> : null}
        {at === 1 ? <Row className="gap-[0.9em]">{words.map((w, i) => <Tok key={w} t={w} id={<span className="sc-in inline-block text-[1.2em] font-semibold" style={wait(300 + i * 150)}>?</span>} />)}</Row> : null}
        {at >= 5 ? <p className={cn("text-center font-medium", at > 5 && "text-muted-foreground")}>“Your lamp will”</p> : null}
      </div>
      <Down className={cn(at < 5 && "invisible")} />
      <div {...now(at === 5 || at === 8)} className="min-h-[3.2em]">
        {at >= 5 ? (
          <Tokenizer>
            {at === 8 ? (
              <p className="flex justify-center gap-[1.6em] pt-[0.3em] font-semibold">
                <span className="sc-in flex items-center gap-[0.2em]"><ArrowDownIcon aria-hidden="true" className="size-[1.1em]" />encode</span>
                <span className="sc-in flex items-center gap-[0.2em]" style={wait(450)}><ArrowUpIcon aria-hidden="true" className="size-[1.1em]" />decode</span>
              </p>
            ) : null}
          </Tokenizer>
        ) : null}
      </div>
      <div {...now(at === 6)} className="min-h-[3.8em]">{at >= 6 ? <Row className="gap-[0.7em]">{tokens}</Row> : null}</div>
      <div {...now(at <= 1 || inside)}>
        <Model className="min-h-[5.6em]">
          {inside ? (
            <p className="flex justify-center gap-[0.8em] font-semibold tabular-nums">{SHORT.map((s) => <span key={s.id} data-flip={`id-${s.id}`} className="inline-block">{s.id}</span>)}</p>
          ) : <span aria-hidden="true" className="text-[1.3em] tracking-[0.3em] text-muted-foreground">×+</span>}
        </Model>
      </div>
      <div {...now(at === 9)} className="min-h-[2.6em]">
        {at === 9 ? (
          <NumberRow>
            <span className="sc-in t-small text-muted-foreground">next token</span>
            <span className="sc-in font-semibold tabular-nums" style={wait(150)}>{BE.id}</span>
            <ArrowRightIcon aria-hidden="true" className="sc-in size-[1.1em] text-muted-foreground" style={wait(400)} />
            <span className="sc-in t-small text-muted-foreground" style={wait(400)}>decode</span>
            <ArrowRightIcon aria-hidden="true" className="sc-in size-[1.1em] text-muted-foreground" style={wait(650)} />
            <span className="sc-in" style={wait(700)}><Tok t={BE.t} on /></span>
          </NumberRow>
        ) : null}
      </div>
    </div>
  );
}

const ODD = ["earbudz", "E-781"];
const WordList = () => (
  <Card title="A list of words" className="text-center">
    <Row>{["Your", "lamp", "will", "thank", "order", "…"].map((w) => <Tok key={w} t={w} />)}</Row>
  </Card>
);

export function Tkbetween({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto flex max-w-[24em] flex-col items-center gap-[1em]", WIDE)}>
        <p className="font-medium">“Your lamp will”</p>
        <Down />
        <Title className="!mb-0">One entry for each word</Title>
        <Row className="gap-[0.8em]">{["Your", "lamp", "will"].map((w, i) => <span key={w} className="sc-in" style={wait(200 + i * 200)}><Tok t={w} /></span>)}</Row>
      </div>
    );
  }
  if (at <= 2) {
    return (
      <div className={cn("mx-auto flex max-w-[24em] flex-col gap-[1em]", WIDE)}>
        <WordList />
        <div {...now(true)} className="grid grid-cols-2 gap-[1em] text-center">
          {ODD.map((w, i) => (
            <div key={w} className="flex flex-col items-center gap-[0.45em]">
              <span data-flip={`odd-${w}`} className="inline-block"><Tok t={w} on={at === 1} /></span>
              {at === 1 ? <Say tone="bad" ms={400 + i * 200} className="t-small">not in the list</Say> : (
                <>
                  <Down />
                  <span className="sc-in" style={wait(250 + i * 150)}><Tok t="unknown" on /></span>
                </>
              )}
            </div>
          ))}
        </div>
        {at === 2 ? <p className="text-center"><Say tone="bad" ms={700}>what the customer wrote is lost</Say></p> : null}
      </div>
    );
  }
  if (at === 3) {
    return (
      <div className={cn("mx-auto flex max-w-[24em] flex-col gap-[1em]", WIDE)}>
        <Card title="A list of single characters" className="text-center">
          <Row>{["a", "b", "c", "d", "e", "…", "z", "0", "…", "9", "-"].map((c, i) => <Tok key={i} t={c} />)}</Row>
        </Card>
        <div className="text-center">
          <p className="mb-[0.5em] font-medium">earbudz</p>
          <Down />
          <Row className="mt-[0.5em]">{[..."earbudz"].map((c, i) => <span key={i} className="sc-in" style={wait(200 + i * 110)}><Tok t={c} on /></span>)}</Row>
        </div>
      </div>
    );
  }
  if (at === 4) {
    return (
      <div className={cn("mx-auto flex max-w-[26em] flex-col gap-[1.2em]", WIDE)}>
        <div>
          <Title className="!mb-[0.5em] text-center">{MESSAGE.words} words</Title>
          <Row>{MESSAGE.text.split(" ").map((w, i) => <Tok key={i} t={w} />)}</Row>
        </div>
        <div {...now(true)}>
          <Title className="!mb-[0.5em] text-center">{MESSAGE.characters} characters</Title>
          <p aria-label={MESSAGE.text} className="flex flex-wrap justify-center gap-[0.18em]">
            {[...MESSAGE.text].map((c, i) => <span key={i} aria-hidden="true" className="sc-fade grid h-[1.7em] w-[1.25em] place-items-center rounded border bg-card" style={wait(200 + i * 18)}>{c === " " ? <Space /> : c}</span>)}
          </p>
        </div>
      </div>
    );
  }
  if (at === 5) {
    return (
      <div className={cn("mx-auto max-w-[24em]", WIDE)}>
        <Title className="text-center">Room in the context window for this message</Title>
        <Bars label="8.5em" room="3em" rows={[
          { label: "By words", value: MESSAGE.words / MESSAGE.characters, text: String(MESSAGE.words), tone: "quiet" },
          { label: "By characters", value: 1, text: String(MESSAGE.characters), strong: true },
        ]} />
        <Note className="mt-[0.8em]">Each entry that the message needs takes one place.</Note>
      </div>
    );
  }
  if (at === 6) {
    return (
      <div className={cn("mx-auto max-w-[28em] text-center", WIDE)}>
        <p className="mb-[0.6em] font-medium">“{MESSAGE.text}”</p>
        <Down />
        <Title className="!mt-[0.5em] !mb-[0.6em]">{MESSAGE.list.length} tokens</Title>
        <Row className="gap-[0.4em]">{MESSAGE.list.map((s, i) => <span key={i} className="sc-in" style={wait(150 + i * 90)}><Tok t={s.t} /></span>)}</Row>
      </div>
    );
  }
  return (
    <div className={cn("mx-auto flex max-w-[24em] flex-col items-center gap-[1em] text-[1.15em]", WIDE)}>
      <p className="font-medium">“<Text t=" earbudz" />”</p>
      <Down />
      <Row className="gap-[0.6em]">{EARBUDZ.map((s, i) => <span key={s.id} className="sc-in" style={wait(200 + i * 220)}><Tok t={s.t} on /></span>)}</Row>
      <p className="t-small text-muted-foreground">{EARBUDZ.length} tokens, and nothing is lost</p>
    </div>
  );
}

/** The words of a merge example in their parts, with how often each one stands in the text. */
export function Words({ state, mark, added }: { state: Round; mark?: readonly [string, string]; added?: boolean }) {
  return (
    <ul aria-label="The words of the text in their parts" className="mx-auto flex flex-col gap-[0.35em]" style={{ width: `${Math.max(...state.words.map(({ parts }) => parts.join("").length)) * 2.15 + 5}em` }}>
      {state.words.map(({ parts, times }, w) => {
        const hits = new Set<number>();
        parts.forEach((p, i) => { if (mark && p === mark[0] && parts[i + 1] === mark[1]) { hits.add(i); hits.add(i + 1); } });
        const made = (p: string) => added && mark !== undefined && p === mark[0] + mark[1];
        const has = hits.size > 0 || parts.some(made);
        let start = 0;
        return (
          <li key={w} className="flex items-center gap-[0.6em]">
            <span className="t-small w-[2.4em] shrink-0 text-right text-muted-foreground tabular-nums">× {times}</span>
            <span className="flex gap-[0.25em]">
              {parts.map((p, i) => {
                const key = `${w}-${start}`;
                start += p.length;
                return <Tok key={key} flip={key} t={p} on={hits.has(i) || made(p)} />;
              })}
            </span>
            <span className={cn("font-semibold tabular-nums", has ? "sc-in" : "invisible")}>+ {times}</span>
          </li>
        );
      })}
    </ul>
  );
}
/** The count of one pair over all words, as a sum. */
export const Sum = ({ state, pair }: { state: Round; pair: readonly [string, string] }) => {
  const hits = state.words.filter(({ parts }) => parts.some((p, i) => p === pair[0] && parts[i + 1] === pair[1]));
  return (
    <p className="text-center font-semibold tabular-nums">
      “{pair[0]} {pair[1]}”: {hits.map((h) => h.times).join(" + ")}{hits.length > 1 ? ` = ${hits.reduce((a, h) => a + h.times, 0)}` : ""}
    </p>
  );
};
export const Pairs = ({ state, lit = 1, most }: { state: Round; lit?: number; most?: number }) => (
  <Row className="gap-x-[0.9em]">
    {state.pairs.slice(0, most).map((p, i) => <span key={p.a + p.b} className={cn("sc-fade rounded border border-transparent px-[0.3em] whitespace-nowrap tabular-nums", i < lit ? LIT : "text-muted-foreground")} style={wait(300 + i * 90)}>{p.a} {p.b}: {p.n}</span>)}
  </Row>
);

const MERGED = TOY.slice(0, 3).map((r) => [r.pairs[0]!.a, r.pairs[0]!.b] as [string, string]);
const rule = (i: number) => `${MERGED[i]!.join(" + ")} → ${MERGED[i]!.join("")}`;
const Merges = ({ lit, muted, list = MERGED }: { lit?: number; muted?: number[]; list?: [string, string][] }) => (
  <ol className="flex flex-col gap-[0.3em]">
    {list.map(([a, b], i) => (
      <li key={a + b} data-flip={`merge-${i}`} className={cn("flex items-center gap-[0.55em] rounded-md border bg-card px-[0.55em] py-[0.2em]", lit === i && LIT, muted?.includes(i) && "opacity-55")}>
        <span className="t-small text-muted-foreground tabular-nums">{i + 1}</span>
        <span className="font-medium whitespace-nowrap">{a} + {b} → {a + b}</span>
      </li>
    ))}
  </ol>
);

export function Tkmerge({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto flex max-w-[20em] flex-col items-center gap-[0.6em]", WIDE)}>
        <Card title="A large amount of text" className="w-full">
          <span aria-hidden="true" className="flex flex-col gap-[0.45em] py-[0.2em]">{["w-full", "w-5/6", "w-11/12", "w-2/3"].map((w) => <i key={w} className={cn("block h-[0.1875rem] rounded-full bg-track", w)} />)}</span>
        </Card>
        <Down />
        <p className="rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1.4em] py-[0.45em] font-semibold">Count</p>
        <Down />
        <Card title="A list of entries" className="w-full">
          <Row>{["the", " lamp", "ing", "…"].map((w, i) => <span key={w} className="sc-in" style={wait(300 + i * 150)}><Tok t={w} /></span>)}</Row>
        </Card>
      </div>
    );
  }
  if (at === 9) {
    return (
      <div className={cn("mx-auto flex max-w-[24em] flex-col items-center gap-[0.8em] text-[1.15em]", WIDE)}>
        <Row><Tok t="lamp" /></Row>
        <Down />
        <Title className="!mb-0">Its {WORD_BYTES.length} bytes</Title>
        <Row className="gap-[0.6em]">{WORD_BYTES.map((b, i) => <span key={i} className="sc-in" style={wait(200 + i * 150)}><Tok id={"lamp"[i]}><span className="tabular-nums">{b}</span></Tok></span>)}</Row>
      </div>
    );
  }
  if (at === 8) {
    return (
      <div className={cn("mx-auto flex max-w-[24em] flex-col items-center gap-[0.8em]", WIDE)}>
        <Card title="Our tiny example" className="text-center">
          <Row>{[..."shipoc", ...MERGED.map((m) => m.join(""))].map((c) => <Tok key={c} t={c} />)}</Row>
          <p className="mt-[0.4em] font-semibold">{MERGED.length} merges</p>
        </Card>
        <Down />
        <Card title="Our model’s tokenizer" className="w-full text-center" ms={400}>
          <p className="text-[1.7em] leading-tight font-semibold tabular-nums">{count(VOCABULARY.qwen.merges)}</p>
          <p>merges</p>
        </Card>
      </div>
    );
  }
  // One text stays on the screen for seven thoughts. A pair stands apart with its count before it is joined.
  // `seen` is how many merges its words have had.
  const seen = [0, 0, 0, 1, 1, 2, 3, 3][at]!;
  const joined = at === 3 || at === 6;
  const mark = at === 2 || at === 3 ? MERGED[0] : at === 4 ? MERGED[1] : at === 5 || at === 6 ? MERGED[2] : undefined;
  const state = TOY[seen]!;
  const fresh = at === 3 || at === 5 || at === 6;
  return (
    <div className={cn("mx-auto flex max-w-[24em] flex-col gap-[0.9em]", WIDE)}>
      <Words state={state} mark={mark} added={joined} />
      <div {...now(at === 2 || at === 4)} className="min-h-[3.4em] text-center">
        {at === 2 ? (
          <>
            <Sum state={TOY[0]!} pair={MERGED[0]!} />
            <div className="t-small mt-[0.3em]"><Pairs state={TOY[0]!} /></div>
          </>
        ) : null}
        {at === 3 ? <p className="font-semibold">{rule(0)}: merge 1</p> : null}
        {at === 4 ? <Sum state={TOY[1]!} pair={MERGED[1]!} /> : null}
        {at === 5 ? (
          <>
            <p className="t-small mb-[0.3em] text-muted-foreground">merge 2: {rule(1)}</p>
            <Sum state={TOY[2]!} pair={MERGED[2]!} />
          </>
        ) : null}
        {at === 6 ? <p className="font-semibold">{rule(2)}: merge 3</p> : null}
      </div>
      <div {...now(at === 1 || at === 7)} className={cn("min-h-[7em]", at !== 7 && "flex flex-col items-center")}>
        {at === 7 ? (
          <div className="flex flex-col items-center"><Merges /></div>
        ) : (
          <Card title="The list" className="text-center">
            <Row>{[..."shipoc", ...MERGED.slice(0, seen).map((m) => m.join(""))].map((c, i) => <Tok key={c} t={c} on={fresh && i === 5 + seen} />)}</Row>
          </Card>
        )}
      </div>
    </div>
  );
}

const Word = ({ parts, lit }: { parts: string[]; lit?: string }) => {
  let start = 0;
  return (
    <Row>
      {parts.map((p) => {
        const key = `c-${start}`;
        start += p.length;
        return <Tok key={key} flip={key} t={p} on={p === lit} />;
      })}
    </Row>
  );
};

export function Tkencode({ at }: { at: number }) {
  if (at <= 2) {
    return (
      <div className={cn("mx-auto flex max-w-[26em] flex-col items-center gap-[1.2em]", WIDE)}>
        <div>
          <Title className="!mb-[0.4em] text-center">Saved merges</Title>
          <Merges lit={at === 2 ? 1 : undefined} muted={at === 2 ? [0, 2] : undefined} />
        </div>
        <div {...now(true)} className="min-h-[4.6em] text-center text-[1.2em]">
          <p className="t-small mb-[0.4em] text-muted-foreground">A new word</p>
          {at === 0 ? <Row><Tok flip="c-0" t="chips" /></Row> : <Word parts={at === 1 ? CHIPS[0]! : CHIPS.at(-1)!} lit={at === 2 ? "ip" : undefined} />}
          {at === 2 ? <p className="sc-in t-small mt-[0.4em] font-semibold" style={wait(500)}>{CHIPS.at(-1)!.length} tokens</p> : null}
        </div>
      </div>
    );
  }
  if (at === 3) {
    return (
      <div className={cn("mx-auto flex max-w-[26em] flex-col items-center gap-[1em]", WIDE)}>
        <div {...now(true)} className="flex min-h-[4.5em] flex-col items-center gap-[0.35em]">
          <Title className="!mb-0">Many messages</Title>
          <Row>{["chips", "lamp", "shop", "chips", "lamp", "chips"].map((w, i) => <span key={i} className="sc-drop" style={wait(i * 160)}><Tok t={w} /></span>)}</Row>
        </div>
        <Down />
        <div>
          <Title className="!mb-[0.4em] text-center">The same merges as before</Title>
          <Merges />
        </div>
      </div>
    );
  }
  if (at === 4) {
    return (
      <div className={cn("mx-auto flex max-w-[24em] flex-col gap-[1.4em] text-center", WIDE)}>
        <Title className="!mb-0">Our model’s tokenizer</Title>
        <div>
          <Row><Tok t={LAMP.t} id={LAMP.id} /></Row>
          <p className="t-small text-muted-foreground">{LAMP_TOKENS.length} token</p>
        </div>
        <div {...now(true)}>
          <Row className="gap-[0.3em]">{LONG.map((s, i) => <span key={s.id} className="sc-in" style={wait(200 + i * 150)}><Tok t={s.t} id={s.id} on /></span>)}</Row>
          <p className="t-small text-muted-foreground">{LONG.length} tokens</p>
        </div>
      </div>
    );
  }
  return (
    <div className={cn("mx-auto flex max-w-[22em] flex-col items-center gap-[0.7em]", WIDE)}>
      <p className="text-center">A rare character<span className="block text-[2.4em] leading-tight font-semibold">{RUNE.sign}</span></p>
      <Down />
      <Title className="!mb-0">Its {RUNE.bytes.length} bytes</Title>
      <Row className="gap-[0.6em]">{RUNE.bytes.map((b, i) => <span key={i} className="sc-in" style={wait(200 + i * 150)}><Tok on><span className="tabular-nums">{b}</span></Tok></span>)}</Row>
    </div>
  );
}
