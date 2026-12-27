import { ArrowDownIcon, ArrowRightIcon, ClockIcon, SearchIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BOXMSG, Grid, Legend, ROOMMSG, WIDE } from "./inside";
import { ARROW, BOXED, Named, Part } from "./parts";
import { AVERAGE_OF_ALL, BOX, CHANCE, GROWTH, HEAD_RESULTS, HEADS, HEADS_JOINED, HEADS_NEW, HELLO, LAYER, LAYERS, LEFT, LONG, MEAN, MISS, MODEL, MONEY_WEIGHTS, MOST, NEAREST, NEW_KIND, OF, ONE_HEAD, ONE_VECTOR, OWN, PLACED, QUERIES, QUERY_ROW, ROOM, SAME_FORM, SAME_KIND, SENTENCES, SHARE, SHOP, SHORT } from "./inside.data";
import { Bars, Formula, now, Say, Title, wait } from "./shapes";
import { Tok } from "./tokens";
import { Fan, type FanItem, thick, Vec } from "./vector";

const list = (numbers: (number | string)[]) => `[${numbers.join(", ")}]`;
const count = (x: number) => x.toLocaleString("en-US");
const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-center text-pretty text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
const Down = ({ ms = 0 }: { ms?: number }) => <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "sc-fade mx-auto")} style={wait(ms)} />;
const Right = ({ ms = 0 }: { ms?: number }) => <ArrowRightIcon aria-hidden="true" className={cn(ARROW, "sc-fade")} style={wait(ms)} />;
const Words = ({ words, on, under }: { words: string[]; on?: string[]; under?: (i: number) => ReactNode }) => (
  <div className="flex flex-wrap items-start justify-center gap-[0.3em]">{words.map((w, i) => <span key={i} className="flex flex-col items-center gap-[0.2em]"><Tok t={w} on={on?.includes(w)} />{under?.(i)}</span>)}</div>
);
const items = (words: string[], line: number[], label?: (string | undefined)[], on = 3): FanItem[] => words.map((t, i) => ({ t, on: i === on, line: line[i], label: label?.[i] }));

/* ---- Why transformers replaced the older way ---- */

const Chain = ({ words, long }: { words: string[]; long?: boolean }) => (
  <div className="flex items-end justify-center gap-[0.2em]">
    {words.map((w, i) => (
      <span key={i} className="sc-in flex items-end gap-[0.2em]" style={wait(i * 220)}>
        <span className="flex flex-col items-center gap-[0.3em]"><Tok t={w} /><ArrowDownIcon aria-hidden="true" className="size-[0.9em] text-muted-foreground" /><span className={cn("rounded-md border-[1.5px] border-muted-foreground bg-card font-semibold", long ? "px-[0.3em] py-[0.2em] text-[0.8em]" : "px-[0.6em] py-[0.4em]")}>RNN</span></span>
        {i < words.length - 1 ? <ArrowRightIcon aria-hidden="true" className="mb-[0.6em] size-[0.9em] text-muted-foreground" /> : null}
      </span>
    ))}
  </div>
);
const SENTENCE = ["Where", "is", "the", "parcel", "that", "I", "sent", "today"];

export function InOld({ at }: { at: number }) {
  if (at <= 1) {
    return (
      <div className={cn(WIDE, "flex flex-col items-center gap-[1em]")}>
        <Chain words={at ? BOXMSG.concat("today") : BOXMSG} long={at === 1} />
        <Named name={at ? "one vector, however long the text is" : "the memory: one vector, passed from step to step"}><span className="sc-in" style={wait(900)}><Vec of={[2, 1, 3, 0]} on /></span></Named>
      </div>
    );
  }
  if (at === 2 || at === 3) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.6em]")}>
        <Small>{at === 2 ? "a translation program in 2014, with attention" : "2017: the attention lines stay, the chain is gone"}</Small>
        <Fan key={at} to={3} tall="4em" className="text-[0.75em]" items={SENTENCE.map((t, i) => ({ t, line: i === 3 ? 5 : 1.5 }))} target={<span className={cn(BOXED, "font-semibold whitespace-nowrap")}>“Paket”</span>} />
        <Small>Say it writes German, and the next word is “Paket”, for “parcel”.</Small>
        {at === 2 ? <div className="mt-[0.4em] opacity-60"><Chain words={["Where", "is", "…"]} long /></div> : null}
      </div>
    );
  }
  if (at === 4) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.8em]")}>
        <Fan to={3} target={<Tok t="light" on />} tall="5em" items={BOXMSG.map((t, i) => ({ t, line: 2.5, on: i === 3 }))} />
        <Small ms={500}>every other token does the same at the same time</Small>
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex max-w-[24em] flex-col gap-[1.4em]")}>
      <div>
        <Title className="!mb-[0.4em]">RNN: one step after the other</Title>
        <div className="flex items-center justify-center gap-[0.3em]">{BOXMSG.map((t, i) => <span key={t} className="sc-in flex items-center gap-[0.3em]" style={wait(i * 350)}>{i ? <Right ms={i * 350} /> : null}<Tok t={t} /></span>)}</div>
      </div>
      <div {...now(true)}>
        <Title className="!mb-[0.4em]">Transformer: all tokens at once</Title>
        <div className="mx-auto flex w-fit flex-col items-stretch gap-[0.25em] rounded-lg border-[1.5px] border-foreground p-[0.4em]">{BOXMSG.map((t) => <span key={t} className="sc-fade flex justify-center" style={wait(1500)}><Tok t={t} /></span>)}</div>
      </div>
    </div>
  );
}

/* ---- Query, key and value ---- */

const THREE = ["box", "is", "light"];
const KINDS = ["query", "key", "value"];
/** Three tokens of the message, each with its three vectors. `rows` is how many of them have a name by now. */
const Vectors = ({ rows, on }: { rows: number; on?: [number, number] }) => (
  <table className="mx-auto border-separate text-center" style={{ borderSpacing: "0.6em" }}>
    <thead><tr><td />{THREE.map((t) => <th key={t} scope="col" className="font-normal"><Tok t={t} on={t === "light"} /></th>)}</tr></thead>
    <tbody>
      {KINDS.map((kind, k) => (
        <tr key={kind}>
          <th scope="row" className="t-small text-left font-semibold">{k < rows ? kind : ""}</th>
          {THREE.map((t, i) => <td key={t}><Vec of={k < rows ? [QUERIES, BOX.keys, BOX.values][k]![i] : undefined} on={on?.[0] === k && on[1] === i} /></td>)}
        </tr>
      ))}
    </tbody>
  </table>
);
const Asks = ({ who, children }: { who: string; children: ReactNode }) => <p className="sc-in mx-auto w-fit rounded-xl border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.35em] text-center" style={wait(300)}><span className="t-small block text-muted-foreground">{who}</span><b>{children}</b></p>;

export function InQkv({ at }: { at: number }) {
  if (at === 2) {
    return (
      <div className={cn(WIDE, "flex max-w-[22em] flex-col gap-[1.6em]")}>
        <Named name="in search, you type the query"><span className={cn(BOXED, "flex items-center gap-[0.5em] !rounded-full !px-[1em]")}><SearchIcon aria-hidden="true" className="size-[1.1em]" />where is my parcel</span></Named>
        <Named name="in attention, it is a vector inside the model"><span className="sc-in" style={wait(400)}><Vec of={BOX.query} on /></span></Named>
      </div>
    );
  }
  if (at === 4) {
    return (
      <div className={cn(WIDE, "flex flex-col items-center gap-[1em]")}>
        <div className="flex items-center justify-center gap-[0.4em]">
          <Named name="query of “light”"><Vec of={BOX.query} on /></Named>
          <span aria-hidden="true" className="sc-bar mb-[1.6em] block h-[0.55em] w-[5em] bg-foreground" />
          <Named name="key of “box”"><Vec of={BOX.keys[0]} on /></Named>
        </div>
        <p className="sc-fade font-semibold" style={wait(500)}>they fit: a large weight for “box”</p>
      </div>
    );
  }
  if (at === 5) {
    return (
      <div className={cn(WIDE, "flex flex-col items-center gap-[0.6em]")}>
        <div className="flex gap-[1.4em]">{THREE.map((t, i) => <Named key={t} name={`value of “${t}”`}><Vec of={BOX.values[i]} /></Named>)}</div>
        <Down ms={300} />
        <span className="sc-in" style={wait(500)}><Named name="weighted average of the values"><Vec of={BOX.average} on /></Named></span>
      </div>
    );
  }
  if (at === 6) {
    return (
      <div className={cn(WIDE, "grid max-w-[24em] grid-cols-2 gap-[1em]")}>
        {([["key of “box”", BOX.keys[0], "makes “box” a good match"], ["value of “box”", BOX.values[0], "what “box” hands over"]] as const).map(([name, of, does], i) => (
          <div key={name} className="sc-in flex flex-col items-center gap-[0.6em] text-center" style={wait(i * 300)}><b>{name}</b><Vec of={of} on /><span className="t-small">{does}</span></div>
        ))}
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex flex-col gap-[0.8em]")}>
      <Vectors rows={at === 0 ? 0 : at === 1 ? 1 : 2} on={at === 1 ? [0, 2] : at === 3 ? [1, 0] : undefined} />
      {at === 0 ? <Small>three new vectors for each token, each from the token’s own</Small> : null}
      {at === 1 ? <Asks who="Say the query of “light” asks">“Which thing is this about?”</Asks> : null}
      {at === 3 ? <Asks who="Say the key of “box” says">“I am a thing.”</Asks> : null}
    </div>
  );
}

/* ---- Weights by hand ---- */

const CELL = "border-l px-[0.3em] py-[0.25em] text-center whitespace-nowrap tabular-nums";
/** The hand example as a table, with the tokens in the same places as in the pictures with lines. */
const Table = ({ head, rows, out }: { head: string[]; rows: { name: string; cells: ReactNode[]; on?: boolean }[]; out?: boolean }) => (
  <table className="t-small mx-auto border-collapse">
    <thead><tr className="border-b-[1.5px] border-muted-foreground"><td />{out ? <th scope="col" className="px-[0.3em] pb-[0.3em] font-normal text-muted-foreground"><Tok t="The" quiet /><span className="block">left out</span></th> : null}{head.map((t) => <th key={t} className="px-[0.3em] pb-[0.3em] font-normal"><Tok t={t} on={t === "light"} /></th>)}</tr></thead>
    <tbody>
      {rows.map((row) => (
        <tr key={row.name} className={cn("sc-fade border-b", row.on && "bg-accent font-semibold")}>
          <th scope="row" className="pr-[0.5em] text-left font-medium">{row.name}</th>
          {out ? <td /> : null}
          {row.cells.map((cell, i) => <td key={i} className={CELL}>{cell}</td>)}
        </tr>
      ))}
    </tbody>
  </table>
);
const HandTag = () => <Small className="mb-[0.5em]">Our small example, by hand</Small>;
const percents = (p: number[]) => p.map((x) => `${x}%`);

/** Say the vectors are longer, so that each dot product is twice as large as in the example, and nothing is divided. */
const RAISED = BOX.products.map((x) => Math.exp(2 * x));
const MANY = Math.round((100 * Math.max(...RAISED)) / RAISED.reduce((a, b) => a + b));

export function InHand({ at }: { at: number }) {
  if (at === 6) {
    return (
      <div className={WIDE}>
        <HandTag />
        <Table head={THREE} rows={[{ name: "divided", cells: percents(BOX.percent) }, { name: "not divided", cells: percents(BOX.percent_without_division), on: true }]} />
        <Small className="mt-[0.8em]" ms={300}>the weights of the same example, with and without the division</Small>
        <div {...now(true)} className="sc-in mt-[1em] border-t pt-[0.8em]" style={wait(700)}>
          <p className="t-small mb-[0.3em] text-muted-foreground">Say many numbers, not divided: the weight of one token</p>
          <Bars label="4em" room="3.5em" rows={[{ label: "box", value: MANY / 100, text: `${MANY}%`, strong: true }]} />
        </div>
      </div>
    );
  }
  const rows = [
    { name: "key", cells: BOX.keys.map(list) },
    { name: "dot product", cells: BOX.products },
    { name: `score (÷ ${Math.sqrt(BOX.query.length)})`, cells: BOX.scores },
    { name: "e to the score", cells: BOX.raised.map((x) => (x === 1 ? "1" : x.toFixed(2))) },
    { name: "weight", cells: percents(BOX.percent) },
  ].slice(0, [0, 1, 2, 3, 4, 5][at]).map((row, i, all) => ({ ...row, on: i === all.length - 1 }));
  return (
    <div className={cn(WIDE, "flex flex-col")}>
      <HandTag />
      {at >= 1 ? <p className="mb-[0.6em] text-center">query of “light”: <b className="font-semibold tabular-nums whitespace-nowrap">{list(BOX.query)}</b></p> : null}
      <Table out={at === 0} head={THREE} rows={rows} />
      {at === 4 ? <p className="sc-fade mt-[0.6em] text-center font-semibold" style={wait(300)}>total: {BOX.total.toFixed(2)}</p> : null}
      {at === 5 ? <p className="sc-fade mt-[0.6em] text-center font-semibold" style={wait(300)}>together: 100%</p> : null}
    </div>
  );
}

/* ---- The new vector ---- */

const Numbers = ({ name, of, on }: { name: string; of: number[]; on?: boolean }) => (
  <p className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[0.6em]"><span className="t-small text-right">{name}</span><span className={cn(BOXED, "font-semibold whitespace-nowrap tabular-nums", on && "border-foreground bg-accent")}>{list(of)}</span></p>
);
const Line = ({ children, ms }: { children: ReactNode; ms?: number }) => <p className="sc-in text-center font-semibold tabular-nums" style={wait(ms ?? 0)}>{children}</p>;
const Big = () => (
  <Formula say="softmax of Q times K transposed divided by the square root of d, times V">
    <mrow><mi>softmax</mi><mo>(</mo><mfrac><mrow><mi>Q</mi><mo>·</mo><msup><mi>K</mi><mi>T</mi></msup></mrow><msqrt><mi>d</mi></msqrt></mfrac><mo>)</mo><mo>·</mo><mi>V</mi></mrow>
  </Formula>
);

/** The tokens of the example by hand. It gave only the scores of “light”, the last one. */
const SEEN = BOXMSG.slice(1);
const SCORES = SEEN.map((_, r) => (r === SEEN.length - 1 ? BOX.scores : SEEN.map(() => "…")));

export function InNew({ at }: { at: number }) {
  const [w1, w2, w3] = BOX.percent.map((p) => p / 100) as [number, number, number];
  if (at === 0 || at === 4) {
    const of = at ? ROOM : BOX;
    return (
      <div className={WIDE}>
        <HandTag />
        <Title className="!mb-[0.4em] text-center">“The {at ? "room" : "box"} is light”</Title>
        <Table head={of.words} rows={[{ name: "weight", cells: percents(of.percent) }, { name: "value", cells: of.values.map(list), on: true }]} />
      </div>
    );
  }
  if (at === 1) {
    const sum = (n: number) => [w1, w2, w3].map((w, i) => `${w}×${BOX.values[i]![n]}`).join(" + ") + ` = ${BOX.average[n]}`;
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.7em]")}>
        <HandTag />
        <Table head={BOX.words} rows={[{ name: "weight", cells: percents(BOX.percent) }, { name: "value", cells: BOX.values.map(list) }]} />
        {["first number", "second number"].map((name, n) => (
          <p key={name} className="sc-in text-center tabular-nums" style={wait(n * 300)}><span className="t-small block text-muted-foreground">{name}</span><b className="font-semibold whitespace-nowrap">{sum(n)}</b></p>
        ))}
      </div>
    );
  }
  if (at === 2 || at === 3) {
    return (
      <div className={cn(WIDE, "flex max-w-[24em] flex-col gap-[0.6em]")}>
        <HandTag />
        <Numbers name="old vector of “light”" of={OWN} />
        <Numbers name="weighted average" of={BOX.average} on={at === 2} />
        {at === 3 ? <div className="sc-in border-t-[1.5px] border-muted-foreground pt-[0.6em]"><Numbers name="new vector of “light”" of={BOX.new} on /></div> : null}
        {at === 3 ? <Small ms={300}>old + average: a residual connection</Small> : null}
      </div>
    );
  }
  if (at === 5) {
    return (
      <div className={cn(WIDE, "flex max-w-[24em] flex-col gap-[0.6em]")}>
        <HandTag />
        <Numbers name="the average in “The room is light”" of={ROOM.average} />
        <Numbers name="new “light” after “room”" of={ROOM.new} on />
        <Numbers name="new “light” after “box”" of={BOX.new} on />
        <Small ms={300}>both started as {list(OWN)}</Small>
      </div>
    );
  }
  if (at === 6) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.8em] text-center")}>
        <HandTag />
        <p className="text-[1.3em] font-semibold">new = x + the sum of weight × value</p>
        <p className="sc-in leading-relaxed tabular-nums" style={wait(300)}>
          <span className="whitespace-nowrap">{list(BOX.new)} =</span> <span className="whitespace-nowrap">{list(OWN)}</span>
          {[w1, w2, w3].map((w, i) => <span key={i} className="block whitespace-nowrap">+ {w} × {list(BOX.values[i]!)}</span>)}
        </p>
      </div>
    );
  }
  if (at === 7) return <div className={WIDE}><Big /><Small ms={300}>the same steps, for all tokens at once</Small></div>;
  if (at === 8) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.8em]")}>
        <Big />
        <ul className="mx-auto flex flex-col gap-[0.3em]">
          {[["Q", "all queries"], ["K", "all keys"], ["V", "all values"], ["d", `how many numbers a key has: ${BOX.query.length}`]].map(([sign, is], i) => <li key={sign} className="sc-in flex gap-[0.7em]" style={wait(i * 150)}><b className="w-[1em]">{sign}</b>{is}</li>)}
        </ul>
      </div>
    );
  }
  if (at === 9) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.3em]")}>
        <Small>Q · Kᵀ ÷ √d: a score for each pair</Small>
        <Grid tight words={SEEN} head="query ↓ key →" scores={SCORES} open />
        <Down ms={600} />
        <div {...now(true)} className="sc-in" style={wait(900)}>
          <Grid tight words={SEEN} head="query ↓ key →" scores={SCORES} />
          <Small>then the causal mask blocks the dashed places</Small>
        </div>
      </div>
    );
  }
  if (at === 10) {
    return (
      <ul className={cn(WIDE, "flex max-w-[22em] flex-col gap-[0.6em]")}>
        {KINDS.map((kind, i) => (
          <li key={kind} className="sc-in grid grid-cols-[auto_auto_1fr_auto_auto] items-center gap-[0.5em]" style={wait(i * 250)}>
            <Named name="“light”"><Vec of={OWN} /></Named><Right /><Part className="!py-[0.3em]">{kind} table</Part><Right /><Named name={kind}><Vec of={[BOX.query, BOX.keys[2], BOX.values[2]][i]} on /></Named>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className={cn(WIDE, "flex flex-col items-center gap-[0.8em]")}>
      <HandTag />
      <Named name="one row of the query table"><span className={cn(BOXED, "font-semibold tabular-nums")}>{list(QUERY_ROW)}</span></Named>
      <Named name="vector of “light”"><span className={cn(BOXED, "font-semibold tabular-nums")}>{list(OWN)}</span></Named>
      <Line ms={200}>{QUERY_ROW.map((q, i) => `${q} × ${OWN[i]}`).join(" + ")} = {BOX.query[0]}</Line>
      <p className="sc-in text-center" style={wait(500)}>query of “light”: <span className="whitespace-nowrap tabular-nums">[<b className="rounded bg-accent px-[0.2em] font-semibold underline underline-offset-4">{BOX.query[0]}</b>, {BOX.query.slice(1).join(", ")}]</span></p>
    </div>
  );
}

/* ---- The order of the words ---- */

const ONE = SENTENCES[0]!.split(" "), TWO = SENTENCES[1]!.split(" ");
const MARKED = ["customer", "shop"];

export function InOrder({ at }: { at: number }) {
  return (
    <div className={cn(WIDE, "flex flex-col gap-[1.4em]")}>
      {[ONE, TWO].map((words, n) => (
        <div key={n} className="flex flex-col items-center gap-[0.5em]">
          <Words words={words} on={at ? ["money"] : MARKED} />
          {at ? <p className="sc-in flex items-center gap-[0.5em]" style={wait(n * 200)}><span className="t-small">new vector of “money”</span><span className={cn(BOXED, "font-semibold")}>?</span></p> : null}
        </div>
      ))}
    </div>
  );
}

/** A message of six tokens, and what its last token, “money”, takes from each. A token keeps its weight in both messages. */
const weightOf = (w: string) => MONEY_WEIGHTS[ONE.indexOf(w)]!;
/** The same letter stands for the same weight. */
const letter = (w: string) => "abc"[[...new Set(MONEY_WEIGHTS.map((x) => x.toFixed(3)))].sort().indexOf(weightOf(w).toFixed(3))]!;
const Money = ({ words, label }: { words: string[]; label?: (w: string, i: number) => string }) => (
  <Fan to={5} tall="2.4em" className="text-[0.78em]" items={words.map((t, i) => ({ t, on: t === "money", line: thick(weightOf(t)), label: label?.(t, i) }))} target={<span className={cn(BOXED, "font-semibold")}>new “money”</span>} />
);
const Turned = ({ place }: { place: number }) => (
  <Named name={`place ${place}`}>
    <svg aria-hidden="true" viewBox="0 0 40 40" className="size-[4em]">
      <line x1={6} y1={34} x2={36} y2={34} strokeWidth={1} strokeDasharray="3 3" className="stroke-muted-foreground" />
      <g className="sc-fade" style={wait(place * 200)} transform={`rotate(${-25 * place} 6 34)`}><path d="M6 34H34M28 30l6 4l-6 4" fill="none" strokeWidth={2.4} className="stroke-foreground" /></g>
    </svg>
  </Named>
);

export function InPlace({ at }: { at: number }) {
  if (at <= 1) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.9em]")}>
        <Money words={ONE} label={at ? letter : undefined} />
        <Money words={TWO} label={at ? letter : undefined} />
        <Small>{at ? "the same letter: the same weight. A thicker line: a larger weight." : "the same six tokens, in two orders. A thicker line: a larger weight."}</Small>
      </div>
    );
  }
  if (at === 3 || at === 4) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[1em]")}>
        {[ONE, TWO].map((words, n) => (
          <div key={n} className="flex flex-col items-center gap-[0.5em]">
            <Words words={words} on={["money"]} under={(i) => <span className="t-small sc-in font-semibold tabular-nums" style={wait(i * 90)}>{at === 3 ? i : `+${i / 10}`}</span>} />
            {at === 4 ? <span className="sc-in" style={wait(500 + n * 200)}><Numbers name="new “money”" of={PLACED[n]!} on /></span> : null}
          </div>
        ))}
        <Small>{at === 3 ? "the number under a token is its place, from 0" : "under a token: what its place adds to the first number"}</Small>
      </div>
    );
  }
  if (at === 5) {
    return (
      <div className={cn(WIDE, "flex max-w-[24em] flex-col gap-[1.4em] text-center")}>
        <div>
          <Title className="!mb-[0.5em]">The 2017 paper: a vector for each place</Title>
          <div className="flex justify-center gap-[1em]">{[[3, 0, 1, 2], [0, 2, 3, 1], [1, 3, 0, 2]].map((of, i) => <Named key={i} name={`place ${i}`}><Vec of={of} /></Named>)}<span>…</span></div>
        </div>
        <div className="sc-in" style={wait(400)}>
          <Title className="!mb-[0.3em]">Many open models: RoPE</Title>
          <p className="t-small">rotary position embedding</p>
        </div>
      </div>
    );
  }
  if (at === 6) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.8em]")}>
        <Title className="!mb-0 text-center">RoPE turns a query</Title>
        <div className="flex justify-center gap-[1.4em]">{[0, 1, 2].map((p) => <Turned key={p} place={p} />)}</div>
        <Small>a key is turned in the same way</Small>
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex flex-col gap-[1em]")}>
      {[ONE, TWO].map((words, n) => {
        const to = words.indexOf("shop");
        return (
          <div key={n} className="flex items-end gap-[0.5em]">
            <div className="min-w-0 flex-1"><Fan to={to} tall="2em" className="text-[0.78em]" delay={n * 300} items={words.map((t, i) => ({ t, on: t === "shop", line: i <= to ? 1.5 : 0 }))} target={<Vec of={SHOP[n]} on />} /></div>
          </div>
        );
      })}
      <Small>“shop” after one layer: it takes from the tokens up to itself</Small>
    </div>
  );
}

/* ---- Several heads ---- */

const HEADLINES = [[2, 9, 1, 3], [9, 2, 2, 2], [2, 2, 9, 2], [2, 2, 2, 9]];
/** All heads as small squares. The first `lit` are the ones that the words count. */
const Heads = ({ lit = 0 }: { lit?: number }) => (
  <div role="img" aria-label={lit ? `${lit} of ${HEADS * LAYERS} heads are marked.` : `${LAYERS} rows of ${HEADS} heads.`} className="mx-auto grid w-full max-w-[16em] gap-[1px]" style={{ gridTemplateColumns: `repeat(${HEADS}, minmax(0, 1fr))` }}>
    {Array.from({ length: HEADS * LAYERS }, (_, i) => <i key={i} className={cn("block h-[0.38em] rounded-[1px] min-[900px]:h-[0.55em]", i < lit ? "bg-foreground" : "bg-foreground/20")} />)}
  </div>
);
const PARTS = [["feed-forward networks", SHARE.feed_forward, "bg-foreground/70"], ["attention", SHARE.attention, "bg-foreground/40"], ["token embedding table", SHARE.embedding, "bg-foreground/15"]] as const;

export function InHeads({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn(WIDE, "grid max-w-[24em] grid-cols-2 gap-x-[1.2em] gap-y-[0.8em]")}>
        {HEADLINES.map((lines, n) => (
          <div key={n} className="rounded-lg border bg-card p-[0.4em]">
            <Small>head {n + 1}</Small>
            <Fan to={3} tall="2em" className="text-[0.75em]" delay={n * 200} items={items(BOXMSG, lines)} target={<Vec of={HEAD_RESULTS[n]} small />} />
          </div>
        ))}
        <Small className="col-span-2">Say these are four heads of one layer</Small>
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn(WIDE, "flex max-w-[24em] flex-col items-center gap-[0.5em]")}>
        <div className="flex gap-[0.6em]">{HEAD_RESULTS.map((of, i) => <Named key={i} name={`head ${i + 1}`}><Vec of={of} small /></Named>)}</div>
        <Down />
        <Named name="joined"><span className="sc-in flex" style={wait(200)}>{HEAD_RESULTS.map((of, i) => <Vec key={i} of={of} small />)}</span></Named>
        <Down ms={300} />
        <Part ms={400}>one more table</Part>
        <Down ms={600} />
        <p className="sc-in flex items-start justify-center gap-[0.5em]" style={wait(800)}>
          <Named name="its result"><Vec of={HEADS_JOINED} /></Named><b>+</b><Named name="vector of “light”"><Vec of={OWN} /></Named><b>=</b><Named name="new vector"><Vec of={HEADS_NEW} on /></Named>
        </p>
      </div>
    );
  }
  if (at === 2) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.5em]")}>
        <Small>{MODEL}: each square is one head</Small>
        <Heads />
        <p className="text-center font-semibold">{LAYERS} layers × {HEADS} heads = {HEADS * LAYERS} heads</p>
      </div>
    );
  }
  if (at === 3) {
    return (
      <div className={cn(WIDE, "max-w-[24em]")}>
        <Title className="!mb-[0.5em] text-center">All parameters of this model</Title>
        <div className="flex h-[2.6em] overflow-hidden rounded-lg">{PARTS.map(([name, share, tone]) => <span key={name} className={cn("sc-bar block h-full border-r-2 border-panel", tone)} style={{ width: `${share}%` }} />)}</div>
        <ul className="mt-[0.8em] flex flex-col gap-[0.3em]">
          {PARTS.map(([name, share, tone], i) => <li key={name} className="sc-fade flex items-center gap-[0.6em]" style={wait(300 + i * 150)}><i aria-hidden="true" className={cn("block size-[0.9em] rounded-[0.2em]", tone)} />{name}<b className="ml-auto font-semibold">{Math.round(share)}%</b></li>)}
        </ul>
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex max-w-[26em] flex-col items-center gap-[0.8em]")}>
      <Named name="the last vector"><Vec of={[3, 1, 0, 2]} on /></Named>
      <Small>a dot product with each row of the token embedding table</Small>
      <ul className="flex flex-col gap-[0.35em]">
        {[[2, 0, 3, 1], [0, 3, 1, 0], [1, 1, 0, 3]].map((of, i) => <li key={i} className="sc-in flex items-center gap-[0.6em]" style={wait(i * 200)}><span className="t-small w-[3.5em] text-right">row {i + 1}</span><Vec of={of} /><Right /><span className="font-semibold">logit of token {i + 1}</span></li>)}
        <li className="text-center text-muted-foreground">⋮</li>
      </ul>
    </div>
  );
}

const WHOLE = (p: number) => (p < 1 ? "<1%" : `${Math.round(p)}%`);
const Real = ({ children }: { children: ReactNode }) => <Small className="mb-[0.4em]">In the real model: {children}</Small>;

export function InSeen({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.6em]")}>
        <Real>one head of the {HEADS * LAYERS}</Real>
        {[BOXMSG, ROOMMSG].map((words, n) => <Fan key={n} to={3} tall="2.2em" delay={n * 300} target={<Tok t="light" on />} items={items(words, ONE_HEAD[n]!.map((p) => (p < 1 ? 0 : 1 + p / 10)), ONE_HEAD[n]!.map(WHOLE))} />)}
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.6em]")}>
        <Real>“light” in “The box is light”</Real>
        <Table head={BOXMSG} rows={[{ name: "heads with their largest weight here", cells: MOST }, { name: `average, layer ${LAYER}`, cells: MEAN.map((p) => `${p}%`) }]} />
        <Fan to={3} tall="3em" target={<Tok t="light" on />} items={items(BOXMSG, MEAN.map((p) => 1 + p / 8))} />
        <Small>lines: the average of the heads in layer {LAYER}</Small>
      </div>
    );
  }
  if (at === 2) {
    const words = ["Hello", ".", ...BOXMSG];
    return (
      <div className={WIDE}>
        <Real>layer {LAYER}, average of its heads</Real>
        <Fan to={5} tall="4em" items={items(words, HELLO.map((p) => 1 + p / 8), HELLO.map(WHOLE), 5)} target={<Tok t="light" on />} />
      </div>
    );
  }
  if (at === 3) {
    return (
      <div className={WIDE}>
        <Title className="!mb-[0.4em] text-center">Every token can see the first one</Title>
        <Grid words={BOXMSG} first />
        <Legend first />
      </div>
    );
  }
  if (at === 4) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.6em]")}>
        <Fan to={3} tall="4em" target={<Tok t="light" on />} items={items(BOXMSG, [9, 1.5, 1.5, 1.5], ["attention sink", undefined, undefined, undefined])} />
        <Small>a head with nothing to find puts its weight on the first token</Small>
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex flex-col gap-[0.5em]")}>
      <Real>where “light” puts its largest weight</Real>
      <Heads lit={MOST[1]} />
      <p className="text-center font-semibold">{MOST[1]} of {HEADS * LAYERS} heads: on “box”</p>
      <Small>the marked heads are put first, not at their places in the model</Small>
    </div>
  );
}

/* ---- Does the vector really change? ---- */

const LISTS = [["weight", ["The box is very light", "My bag was so light", "This suitcase is quite light"]], ["brightness", ["The room is very light", "My kitchen was so light", "This office is quite light"]]] as const;
const Forty = ({ same }: { same?: boolean }) => (
  <div aria-label={same ? "40 equal vectors" : "40 different vectors"} role="img" className="grid grid-cols-10 justify-items-center gap-[0.25em] text-[0.8em]">
    {Array.from({ length: 40 }, (_, i) => <span key={i} className="sc-fade" style={wait(same ? 0 : 400 + i * 15)}><Vec of={same ? OWN : [(i * 7) % 5, (i * 3) % 4, (i * 5) % 4, (i * 11) % 5]} small className="!gap-0 !p-[0.1em]" /></span>)}
  </div>
);
const Counts = ({ rows }: { rows: [string, number, boolean?][] }) => (
  <Bars label="8.5em" room="5em" thick="1.5em" gap="0.7em" rows={rows.map(([label, n, strong]) => ({ label: <span className="t-small">{label}</span>, value: n / OF, text: `${n} of ${OF}`, tone: strong ? "ink" : "quiet", strong }))} />
);

export function InLight({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.8em]")}>
        {LISTS.map(([name, rows]) => (
          <div key={name} className="rounded-lg border bg-card px-[0.8em] py-[0.5em]">
            <p className="t-small text-muted-foreground">20 sentences about {name}</p>
            {rows.map((r) => <p key={r}>{r.replace(/light$/, "")}<b className="font-semibold">light</b></p>)}
            <p className="text-muted-foreground">⋮</p>
          </div>
        ))}
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn(WIDE, "flex max-w-[26em] flex-col gap-[0.6em]")}>
        <Small>“light” at the start</Small><Forty same />
        <Down ms={300} />
        <Small ms={400}>“light” after layer {LAYER} of {LAYERS}</Small><Forty />
      </div>
    );
  }
  if (at === 2) {
    return (
      <div className={cn(WIDE, "flex max-w-[24em] flex-col items-center gap-[0.8em]")}>
        <p className="flex items-center gap-[0.5em]"><Named name="one vector"><Vec of={ONE_VECTOR} /></Named><b>−</b><Named name="average of all 40"><Vec of={AVERAGE_OF_ALL} /></Named><b>=</b><Named name="what is left"><Vec of={LEFT} on /></Named></p>
        <Down ms={300} />
        <p className="sc-in flex items-center gap-[0.5em]" style={wait(500)}><Vec of={LEFT} on /><span aria-hidden="true" className="w-[4em] border-t-[2px] border-foreground" /><Vec of={NEAREST} /></p>
        <Small ms={600}>joined to its nearest neighbour: the most alike of the other 39</Small>
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex flex-col gap-[0.9em]")}>
      <Title className="!mb-0 text-center">Nearest neighbour of the same kind</Title>
      <Counts rows={at === 3 ? [["our two groups", SAME_KIND, true], ["groups mixed by chance, on average", CHANCE]] : [["our two groups", SAME_KIND, true]]} />
      {at === 4 ? <p className="sc-in text-center text-[1.15em] font-semibold" style={wait(500)}>weight or brightness: does the model know?</p> : null}
    </div>
  );
}

export function InSplit({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.9em]")}>
        <Title className="!mb-0 text-center">Nearest neighbour of the same kind</Title>
        <Counts rows={[["“light”: two meanings", SAME_KIND, true], ["“new”: one meaning", NEW_KIND, true]]} />
        <p className="sc-in text-center font-semibold" style={wait(600)}>the meaning of “light”: not shown by this test</p>
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn(WIDE, "flex max-w-[24em] flex-col items-center gap-[0.3em] text-center")}>
        <p className={BOXED}>{MISS[0]}</p>
        <Small>nearest neighbour ↓</Small>
        <p className={cn(BOXED, "sc-in")} style={wait(300)}>{MISS[1]}</p>
        <Small ms={400}>the one miss, as {SAME_KIND} of {OF} were right: the same form, but one is about brightness and one about weight</Small>
        <p className="sc-fade mt-[0.6em] font-semibold" style={wait(500)}>same form: {SAME_FORM} of {OF}</p>
      </div>
    );
  }
  return (
    <div className={WIDE}>
      <Fan to={3} tall="4em" target={<Named name="vector of “light”"><Vec of={BOX.new} on /></Named>} items={items(BOXMSG, [2.5, 2.5, 2.5, 2.5])} />
    </div>
  );
}

/* ---- What a long prompt costs ---- */

const times = (a: number, b: number) => Math.round(a / b);
/** Say these are the vectors of the twelve patches, row by row. Squares that show the same get the same numbers. */
const WALL = [0, 0, 0, 1], TABLE = [1, 0, 0, 0];
const PATCH_VECTORS = [WALL, [0, 1, 2, 0], [0, 2, 1, 0], WALL, WALL, [3, 2, 1, 0], [2, 3, 0, 1], WALL, TABLE, [1, 1, 3, 2], [1, 2, 2, 3], TABLE];
/** An image of a lamp on a table, cut into 4 × 3 squares. */
const Patches = () => (
  <div className={cn(WIDE, "flex max-w-[18em] flex-col items-center gap-[0.5em]")}>
    <svg viewBox="-1 -1 114 86" role="img" aria-label="An image of a lamp, cut into 12 squares." className="w-full max-w-[13em]">
      <rect width={112} height={84} className="fill-card stroke-muted-foreground" />
      <path d="M40 16H72L86 44H26Z" className="fill-foreground/55" />
      <path d="M53 44H59V70H53Z M36 70H76V75H36Z" className="fill-foreground/80" />
      <path d="M0 75H112V84H0Z" className="fill-foreground/15" />
      <path d="M28 0V84 M56 0V84 M84 0V84 M0 28H112 M0 56H112" className="sc-fade stroke-foreground" strokeDasharray="3 2" style={wait(300)} />
    </svg>
    <Down ms={500} />
    <p className="sc-in rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.25em] font-semibold" style={wait(600)}>neural network</p>
    <Down ms={700} />
    <div {...now(true)} className="grid grid-cols-4 gap-[0.35em]">{PATCH_VECTORS.map((v, i) => <span key={i} className="sc-in flex" style={wait(800 + i * 40)}><Vec of={v} small /></span>)}</div>
  </div>
);
export function InCost({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn(WIDE, "flex flex-col items-center gap-[0.3em]")}>
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="grid grid-cols-[5em_repeat(4,2em)] items-center gap-[0.3em]">
            <span className="t-small text-right">token {n}</span>
            {[1, 2, 3, 4].map((c) => <span key={c}>{c <= n ? <i className="sc-in block size-[2em] rounded-[0.25em] bg-foreground/35" style={wait((n * (n - 1)) / 2 * 90 + c * 90)} /> : null}</span>)}
          </div>
        ))}
        <Small>each square: one pair</Small>
      </div>
    );
  }
  if (at === 1) {
    const side = 100, small = side * (SHORT.tokens / LONG.tokens);
    return (
      <svg viewBox="-2 -2 160 118" role="img" aria-label="Two triangles of pairs. The second has a side ten times as long." className="mx-auto w-full max-w-[24em]">
        <path d={`M0 ${side - small}V${side}H${small}Z`} className="sc-fade fill-foreground/35" />
        <path d={`M52 0V${side}H${52 + side}Z`} className="sc-fade fill-foreground/35" style={wait(300)} />
        <g fontSize={7} className="fill-foreground font-semibold">
          <text x={0} y={side - small - 4}>{count(SHORT.tokens)} tokens</text>
          <text x={94} y={20}>{count(LONG.tokens)} tokens</text>
          <text x={0} y={side + 11}>≈ {count(Math.round(SHORT.pairs / 1e4) * 1e4)} pairs</text>
          <text x={82} y={side + 11}>≈ {Math.round(LONG.pairs / 1e6)} million pairs</text>
        </g>
      </svg>
    );
  }
  if (at === 2) {
    const pairs = times(LONG.for_pairs, SHORT.for_pairs), rest = times(LONG.for_rest, SHORT.for_rest);
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.8em]")}>
        <Title className="!mb-0 text-center">A prompt ten times longer</Title>
        <Bars label="6em" room="6.5em" rows={[{ label: "the pairs", value: 1, text: `${pairs} times`, strong: true }, { label: "the other work", value: rest / pairs, text: `${rest} times`, tone: "quiet" }]} />
      </div>
    );
  }
  if (at === 3 || at === 4) {
    const rows = [SHORT, LONG].map((r, i) => ({
      label: <span className="t-small">{count(r.tokens)} tokens</span>,
      value: at === 3 ? r.percent / 100 : i ? 1 : 1 / GROWTH,
      text: at === 3 ? `${Math.round(r.percent * 10) % 10 && !i ? r.percent : Math.round(r.percent)}%` : i ? `about ${Math.round(GROWTH / 10) * 10} times` : "1 time",
      tone: i ? ("ink" as const) : ("quiet" as const),
    }));
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.8em]")}>
        <Title className="!mb-0 text-center">{at === 3 ? "Share of all multiplications that is for pairs" : "All multiplications"}</Title>
        <Bars label="7em" room="7.5em" rows={rows} />
      </div>
    );
  }
  if (at === 5) {
    return (
      <div className={cn(WIDE, "grid max-w-[24em] grid-cols-2 gap-[1em] text-center")}>
        {[["One price", "for each token of the prompt"], ["A higher price", "for each token above a length"]].map(([a, b], i) => <div key={a} className="sc-in rounded-lg border bg-card px-[0.6em] py-[0.8em]" style={wait(i * 300)}><p className="t-small text-muted-foreground">{i ? "Some APIs" : "Many APIs"}</p><b>{a}</b><p className="t-small">{b}</p></div>)}
      </div>
    );
  }
  if (at === 7) return <Patches />;
  if (at === 8) {
    const [across, down] = [1120, 840].map((side) => side / 28);
    return (
      <div className={cn(WIDE, "flex flex-col items-center gap-[0.8em] text-center")}>
        <p className="t-small text-muted-foreground">One row of vectors, in one context window</p>
        <div className="flex w-full items-stretch justify-center gap-[0.4em]">
          {[{ name: "from the text", vectors: [[1, 0, 2, 0], [0, 2, 1, 3]] }, { name: "from the image", vectors: [0, 1, 5].map((i) => PATCH_VECTORS[i]!) }].map(({ name, vectors }, k) => (
            <div key={name} {...now(k === 1)} className={cn("sc-in flex flex-col items-center gap-[0.4em] rounded-lg border px-[0.4em] py-[0.5em]", k && "border-[1.5px] border-foreground")} style={wait(k * 400)}>
              <span className="flex items-center gap-[0.3em]">{vectors.map((v, i) => <Vec key={i} of={v} small />)}{k ? <span className="text-muted-foreground">…</span> : null}</span>
              <span className="t-small">{name}</span>
            </div>
          ))}
        </div>
        <p className="sc-in tabular-nums" style={wait(800)}>1,120 ÷ 28 = {across} and 840 ÷ 28 = {down}</p>
        <p className="sc-in text-[1.2em] font-semibold tabular-nums" style={wait(1000)}>{across} × {down} = {count(across! * down!)} tokens</p>
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex max-w-[24em] flex-col gap-[0.9em]")}>
      {[["A short prompt", 2, "less work"], ["A long prompt", 7, "more work: it can mean a longer wait"]].map(([name, lines, says], i) => (
        <div key={name} className="sc-in rounded-lg border bg-card px-[0.8em] py-[0.5em]" style={wait(i * 300)}>
          <b>{name}</b>
          <span aria-hidden="true" className="my-[0.4em] flex flex-col gap-[0.25em]">{Array.from({ length: lines as number }, (_, n) => <i key={n} className="block h-[0.1875rem] rounded-full bg-track" />)}</span>
          <p className="t-small flex items-center gap-[0.4em]"><ClockIcon aria-hidden="true" className="size-[1.1em]" />{says}</p>
        </div>
      ))}
      {at === 9 ? <Say tone="ok" ms={700}>send only what the question needs</Say> : null}
    </div>
  );
}
