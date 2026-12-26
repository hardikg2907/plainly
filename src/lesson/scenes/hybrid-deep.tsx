import { ArrowRightIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ASKED_CODES, BM25, CODE, CONSTANT, COPIES, COUNTED, ERROR, LENGTHS, LIST, ORDER, PIECES, REPAIRED, RRF, TYPED, WEIGHTED } from "./hybrid-deep.data";
import { Ask, Bars, Mark, Note, Paper, range, Title, wait } from "./shapes";

/** These pictures have few parts, so they are drawn larger beside the words. */
const WIDE = "mx-auto max-w-[30em] min-[900px]:text-[1.3em]";
const two = (x: number) => x.toFixed(2);
const three = (x: number) => x.toFixed(3);

/** A calculation, large, under the thing that it is about. */
const Sum = ({ children, className, ms = 250 }: { children: ReactNode; className?: string; ms?: number }) => (
  <p className={cn("sc-in text-center text-[1.3em] leading-snug font-semibold text-balance tabular-nums max-[899px]:text-[1.1em]", className)} style={wait(ms)}>{children}</p>
);

const Piece = ({ title, children, ms }: { title: string; children: ReactNode; ms: number }) => (
  <div className="sc-in" style={wait(ms)}><Paper tag={title}>{children}</Paper></div>
);
const Total = ({ children, ms }: { children: ReactNode; ms: number }) => (
  <p className="sc-fade mt-[0.5em] border-t pt-[0.3em] font-semibold" style={wait(ms)}>{children}</p>
);

/** Words of a long text as short lines. The marked ones are words of the question. */
const Lines = ({ count, marked }: { count: number; marked: number[] }) => (
  <span aria-hidden="true" className="mt-[0.4em] flex flex-wrap gap-[0.3em]">
    {range(count).map((i) => <i key={i} className={cn("block h-[0.6em] rounded-[2px]", marked.includes(i) ? "w-[1.8em] border-2 border-keyword bg-keyword" : "w-[1.3em] bg-track")} />)}
  </span>
);

export function Counted({ at }: { at: number }) {
  if (at === 1) return (
    <ul className={cn(WIDE, "flex flex-col gap-[1.2em]")}>
      <li className="sc-in">
        <p className="t-small text-muted-foreground">The question</p>
        <p className="flex flex-wrap items-center gap-[0.6em]">{["what", "does"].map((w) => <del key={w} className="font-mono text-muted-foreground">{w}<span className="sr-only"> (skipped)</span></del>)}<Word hit>e-781</Word><Word hit>mean</Word></p>
        <p className="t-small mt-[0.3em] text-muted-foreground">Crossed out: a common word, which is skipped.</p>
      </li>
      <li className="sc-in" style={wait(350)}>
        <p className="t-small text-muted-foreground">The chunk</p>
        <p className="flex flex-wrap items-center gap-[0.6em]"><b className="font-semibold">“means”</b><ArrowRightIcon role="img" aria-label="becomes" className="size-[1em] text-muted-foreground" /><Word hit>mean</Word></p>
      </li>
    </ul>
  );
  if (at === 4) return (
    <div className={WIDE}>
      <Title>Right page in the top 3, of {BM25.n} questions</Title>
      <Bars label="7.4em" room="5em" thick="2.4em" gap="1.2em" step={350} rows={[
        { label: "Counting words", value: COUNTED.hits / COUNTED.n, text: `${COUNTED.hits} of ${COUNTED.n}`, tone: "keyword" },
        { label: "BM25", value: BM25.hits / BM25.n, text: `${BM25.hits} of ${BM25.n}`, tone: "keyword", strong: true },
      ]} />
    </div>
  );
  return (
    <div key={at} className={WIDE}>
      {at === 3 ? null : <Ask className="mb-[1em]">{at ? "What does E-781 mean for my order?" : "What does E-781 mean?"}</Ask>}
      {at === 0 ? (
        <Piece title="A chunk" ms={200}>
          <p>What <Mark>E-781</Mark> <Mark>means</Mark>: the bank did not answer. Try again in five minutes.</p>
          <Total ms={600}>2 words found: 2 points</Total>
        </Piece>
      ) : at === 2 ? (
        <div className="grid grid-cols-2 items-start gap-[0.8em]">
          <Piece title="Chunk with the code" ms={150}><p><Mark>E-781</Mark>: the bank did not answer.</p><Total ms={500}>1 point</Total></Piece>
          <Piece title="Chunk about orders" ms={300}>
            <p className="flex flex-wrap gap-[0.25em]">{range(10).map((i) => <Mark key={i}>order</Mark>)}</p>
            <Total ms={700}>10 points</Total>
          </Piece>
        </div>
      ) : (
        <div className="flex flex-col gap-[0.8em]">
          <Piece title="A short chunk" ms={0}><Lines count={8} marked={[2]} /></Piece>
          <Piece title="A long chunk" ms={300}><Lines count={40} marked={[3, 14, 22, 33]} /></Piece>
        </div>
      )}
    </div>
  );
}

interface Column { label: string; value: number; text: string; on?: boolean }
/** One row of columns that stays while each step of the score changes it. */
function Columns({ cols, max }: { cols: (Column | undefined)[]; max: number }) {
  return (
    <ul className="grid grid-cols-3 gap-[1em]">
      {cols.map((c, i) => (
        <li key={i} className="flex flex-col items-center gap-[0.35em]">
          <span className="flex h-[8em] w-full flex-col justify-end max-[899px]:h-[5.5em]">
            <b className="text-center text-[1.15em] font-semibold tabular-nums">{c?.text ?? "\u00a0"}</b>
            {/* The column keeps its place when a step has nothing for it, so it can grow there. */}
            <span aria-hidden="true" className="sc-soft block h-[80%] w-full origin-bottom" style={{ transform: `scaleY(${c ? c.value / max : 0})` }}>
              <i className={cn("sc-rise block size-full rounded-t-[0.25rem] border-2 border-keyword", c?.on === false ? "bg-keyword-soft" : "bg-keyword")} />
            </span>
          </span>
          <span className="t-small w-full border-t-[1.5px] border-muted-foreground pt-[0.25em] text-center font-medium">{c?.label ?? "\u00a0"}</span>
        </li>
      ))}
    </ul>
  );
}

const NAMES = [CODE, ORDER, ERROR];
const copy = (n: number) => `TF ${n}`;
const length = (i: number, on = true): Column => ({ label: ["half as long", "average", "twice as long"][i]!, value: LENGTHS[i]!.factor, text: i === 1 ? "1" : two(LENGTHS[i]!.factor), on });
const factorOf = (long: number) => `2.2 ÷ (1 + 1.2 × ${long})`;

/** The beats 0 to 6 are about rare and repeated words, and 7 to 12 about the length. */
function step(at: number): { title: string; max: number; cols: (Column | undefined)[]; under: ReactNode } {
  const without = `${PIECES - CODE.pieces}.5`, withIt = `${CODE.pieces}.5`, odds = (1 + (PIECES - CODE.pieces + 0.5) / (CODE.pieces + 0.5)).toFixed(1);
  if (at < 2) return {
    title: `Chunks with the word, of ${PIECES}`, max: PIECES,
    cols: NAMES.map((w, i) => ({ label: `“${w.text}”`, value: w.pieces, text: String(w.pieces), on: at === 0 || i === 0 })),
    under: at ? <>{without} ÷ {withIt} + 1 ≈ {odds}</> : null,
  };
  if (at < 4) return {
    title: "IDF of each word", max: CODE.points,
    cols: NAMES.map((w, i) => at === 3 || i === 0 ? { label: `“${w.text}”`, value: w.points, text: two(w.points) } : undefined),
    under: at === 2 ? <>ln({odds}) = {two(CODE.points)}</> : null,
  };
  if (at < 7) return {
    title: "What each TF counts", max: 1.5,
    cols: [{ label: copy(1), value: COPIES[0]!.factor, text: "1", on: at === 5 }, at === 6 ? { label: copy(2), value: COPIES[1]!.factor, text: three(COPIES[1]!.factor) } : undefined, undefined],
    under: at === 5 ? <>1 × 2.2 ÷ (1 + 1.2) = 1</> : <>2 × 2.2 ÷ (2 + 1.2) = {three(COPIES[1]!.factor)}<span className="block">= 1 + {three(COPIES[1]!.factor - 1)}</span></>,
  };
  const title = "What a TF of 1 counts";
  const b = (times: number, long: number) => <span className="block">L = 0.25 + 0.75 × {times} = {long}</span>;
  if (at === 7) return { title, max: 1.5, cols: [undefined, length(1), undefined], under: <>TF + 1.2 × <Mark>L</Mark><span className="t-small mt-[0.4em] block font-medium">L = 0.25 + 0.75 × length ÷ average length</span></> };
  if (at === 8) return { title, max: 1.5, cols: [undefined, length(1), undefined], under: <>TF × 2.2 ÷ (TF + 1.2 × L)<span className="t-small mt-[0.4em] block font-medium">k1 = <Mark>1.2</Mark>, so 2.2 = k1 + 1</span><span className="t-small block font-medium">b = <Mark>0.75</Mark>, so 0.25 = 1 − b</span></> };
  if (at === 9) return { title, max: 1.5, cols: [undefined, length(1, false), length(2)], under: <>{b(2, LENGTHS[2]!.long)}{factorOf(LENGTHS[2]!.long)} = {two(LENGTHS[2]!.factor)}</> };
  return { title, max: 1.5, cols: [length(0), length(1, false), length(2, false)], under: <>{b(0.5, LENGTHS[0]!.long)}{factorOf(LENGTHS[0]!.long)} = {two(LENGTHS[0]!.factor)}</> };
}

export function Weigh({ at }: { at: number }) {
  if (at === 4) return (
    <div className={WIDE}>
      <Piece title="Say a chunk" ms={0}><p>The bank sent an <Mark>error</Mark>. Wait after this <Mark>error</Mark>, and try again.</p><Total ms={500}>TF of “error”: 2</Total></Piece>
    </div>
  );
  if (at === 12) return (
    <div className={WIDE}>
      <Title>E-781 in its real list</Title>
      <Bars label="7.4em" room="4em" thick="2em" gap="1em" step={300} rows={[{ label: "This list", value: 1, text: String(LIST.length), tone: "keyword", strong: true }, { label: "Average chunk", value: LIST.average / LIST.length, text: LIST.average.toFixed(1), tone: "keyword" }]} />
      <Sum ms={700} className="mt-[1em]"><span className="block">L = 0.25 + 0.75 × {LIST.length} ÷ {LIST.average.toFixed(1)} = {two(LIST.part)}</span>{two(CODE.points)} × {factorOf(Number(two(LIST.part)))} = {two(LIST.score)}</Sum>
    </div>
  );
  if (at === 11) return (
    <div className={WIDE}>
      <Title>The BM25 score of one chunk</Title>
      <ul className="flex flex-col gap-[0.6em]">
        {["first word", "next word"].map((w, i) => (
          <li key={w} className="sc-in flex flex-wrap items-center justify-between gap-x-[1em] rounded-lg border bg-card px-[1em] py-[0.6em]" style={wait(i * 250)}>
            <span className="text-muted-foreground">{w}</span><b className="font-semibold">IDF × factor</b>
          </li>
        ))}
      </ul>
      <Sum ms={600} className="mt-[0.6em] border-t-[1.5px] border-muted-foreground pt-[0.4em]">added: the score</Sum>
    </div>
  );
  const { title, max, cols, under } = step(at);
  return (
    <div className={WIDE}>
      <Title>{title}</Title>
      <Columns cols={cols} max={max} />
      {/* One height for all beats, so the columns stand still. */}
      <div className="mt-[1em] min-h-[4.6em] max-[899px]:mt-[0.5em] max-[899px]:min-h-[3.8em]"><div key={at}>{under ? <Sum>{under}</Sum> : null}</div></div>
    </div>
  );
}

const Row = ({ place, name, children, ms, tone }: { place: ReactNode; name: string; children?: ReactNode; ms: number; tone?: string }) => (
  <li className={cn("sc-in flex items-center gap-[0.7em] rounded-lg border bg-card px-[0.8em] py-[0.3em]", tone)} style={wait(ms)}>
    <span className="text-muted-foreground tabular-nums">{place}</span><b className="font-semibold">Page {name}</b>
    {children ? <span className="ml-auto text-right font-semibold tabular-nums">{children}</span> : null}
  </li>
);
const LISTS = [["Vector search", "text-meaning", "ABC"], ["Keyword search", "text-keyword", "DBC"]] as const;
const four = (x: number) => x.toFixed(4);

export function Byhand({ at }: { at: number }) {
  if (at === 4) return (
    <div className={WIDE}>
      <Title>Right page in the top 3</Title>
      <Bars label="6em" room="5em" thick="2.4em" gap="1.2em" step={350} rows={[
        { label: "k = 0", value: CONSTANT.zero / CONSTANT.n, text: `${CONSTANT.zero} of ${CONSTANT.n}` },
        { label: "k = 60", value: CONSTANT.sixty / CONSTANT.n, text: `${CONSTANT.sixty} of ${CONSTANT.n}`, strong: true },
      ]} />
    </div>
  );
  const zero = at === 3;
  return (
    <div className={WIDE}>
      <div className="grid grid-cols-2 gap-[1em]">
        {LISTS.map(([name, ink, pages], n) => (
          <section key={name}>
            <p className={cn("mb-[0.4em] font-semibold", ink)}>{name}</p>
            <ul className="flex flex-col gap-[0.3em]">{[...pages].map((p, i) => <Row key={p} place={i + 1} name={p} ms={n * 300 + i * 90} />)}</ul>
          </section>
        ))}
      </div>
      {/* Its room is there from the start, so the two lists stand still. */}
      <div className="mt-[1em] min-h-[8.5em] max-[899px]:mt-[0.6em] max-[899px]:min-h-[7.5em]">
        {at === 0 ? <Sum ms={800}>1 ÷ (60 + rank)</Sum> : (
          <div key={zero ? "zero" : "sixty"} data-now>
            <p className="mb-[0.4em] font-semibold">{zero ? "Fused, with k = 0" : "Fused"}</p>
            <ul className="flex flex-col gap-[0.3em]">
              <Row place={zero ? "tie" : 1} name="B" ms={100} tone="border-foreground">{zero ? "0.5 + 0.5 = 1" : `2 × 1 ÷ 62 = ${four(RRF.second)}`}</Row>
              <Row place={zero ? "tie" : 2} name="A" ms={350}>{zero ? "1 ÷ 1 = 1" : `1 ÷ 61 = ${four(RRF.first)}`}</Row>
            </ul>
            {at === 2 ? <Sum ms={0} className="mt-[0.5em]">B: 1 ÷ (60 + <Mark>2</Mark>) + 1 ÷ (60 + <Mark>2</Mark>)</Sum> : null}
          </div>
        )}
      </div>
    </div>
  );
}

/** One word, as the program cuts a text. */
const Word = ({ children, hit }: { children: ReactNode; hit?: boolean }) => (
  <span className={cn("rounded-md border-[1.5px] px-[0.6em] py-[0.15em] font-mono font-semibold", hit ? "border-keyword bg-keyword-soft" : "border-control-border bg-card")}>{children}</span>
);
const Cut = ({ who, text, words, mark, ms }: { who: string; text: string; words: string[]; mark?: string; ms: number }) => (
  <li className="sc-in" style={wait(ms)}>
    <p className="t-small text-muted-foreground">{who}</p>
    <p className="flex flex-wrap items-center gap-[0.6em]">
      <b className="min-w-[5.5em] font-semibold">“{text}”</b><ArrowRightIcon role="img" aria-label="is cut into" className="size-[1em] text-muted-foreground" />
      {words.map((w) => <Word key={w} hit={w === mark}>{w}</Word>)}
    </p>
  </li>
);

/** A mark for each question. A filled one found its page, and an empty one did not. */
const Marks = ({ hits, n, ms, thin }: { hits: number; n: number; ms: number; thin?: boolean }) => (
  <span aria-hidden="true" className={cn("sc-fade grid grid-cols-[repeat(12,minmax(0,1fr))] gap-[0.2em]", thin && "max-[899px]:grid-cols-[repeat(24,minmax(0,1fr))] max-[899px]:gap-[2px]")} style={wait(ms)}>
    {range(n).map((i) => <i key={i} className={cn("block h-[0.9em] rounded-[3px] border-[1.5px]", i < hits ? "border-foreground bg-foreground" : "border-control-border")} />)}
  </span>
);
const Found = ({ title, rows, thin }: { title: string; rows: [string, number][]; thin?: boolean }) => (
  <div className={WIDE}>
    <Title>{title}</Title>
    <ul className="flex flex-col gap-[0.8em] max-[899px]:gap-[0.5em]">
      {rows.map(([name, hits], i) => (
        <li key={name}>
          <p className="mb-[0.2em] flex justify-between gap-[1em] font-medium"><span>{name}</span><b className="font-semibold tabular-nums">{hits} of {TYPED.written.n}</b></p>
          <Marks hits={hits} n={TYPED.written.n} ms={i * (thin ? 150 : 300)} thin={thin} />
        </li>
      ))}
    </ul>
    <Note className="mt-[0.7em]">A filled mark is a question with the right page in the top 3.</Note>
  </div>
);
const results = (w: "joined" | "word"): [string, number][] => [["Keyword search", TYPED[w].keyword], ["Vector search", TYPED[w].meaning], ["Hybrid search", TYPED[w].joined]];
const AFTER = (["written", "joined", "spaced", "word", "small"] as const).map((w, i): [string, number] => [["E-781", "E781", "E 781", "error 781", "e-781"][i]!, TYPED[w].splitJoined]);

export function Typed({ at }: { at: number }) {
  if (at === 0) return (
    <div className={cn(WIDE, "flex flex-col gap-[1em]")}>
      <div className="sc-in"><Paper tag="The help page says">E-781</Paper></div>
      <div className="sc-in" style={wait(350)}><p className="t-small text-muted-foreground">A customer types</p><Ask>What does E781 mean?</Ask></div>
    </div>
  );
  if (at === 1) return (
    <div className={WIDE}>
      <Title>{TYPED.written.n} code questions</Title>
      <ul className="grid grid-cols-[auto_auto_auto] items-center justify-center gap-x-[1em] gap-y-[0.4em] font-mono font-semibold">
        {ASKED_CODES.map((c, i) => (
          <Fragment key={c}>
            <li className="sc-in" style={wait(i * 250)}>{c}</li>
            <li aria-hidden="true" className="sc-fade" style={wait(i * 250)}><ArrowRightIcon className="size-[1em] text-muted-foreground" /></li>
            <li className="sc-in" style={wait(150 + i * 250)}>{c.replace("-", "")}</li>
          </Fragment>
        ))}
      </ul>
      <p className="mt-[0.4em] text-center text-muted-foreground">…</p>
    </div>
  );
  if (at === 2 || at === 3) return (
    <ul className={cn(WIDE, "flex flex-col gap-[1.2em]")}>
      <Cut who="The page" text="E-781" words={["e-781"]} ms={0} />
      {at === 3 ? <Cut who="The question" text="E781" words={["e", "781"]} ms={150} /> : null}
    </ul>
  );
  if (at === 4) return <Found title="Typed as “E781”" rows={results("joined")} />;
  if (at === 5) return (
    <div className={WIDE}>
      <ul><Cut who="The question" text="error 781" words={["error", "781"]} mark="error" ms={0} /></ul>
      <p className="mt-[1em] mb-[0.4em] font-medium">“error” is in {ERROR.pieces} of {PIECES} chunks</p>
      <ul aria-hidden="true" className="sc-fade grid grid-cols-[repeat(15,minmax(0,1fr))] gap-[0.25em]" style={wait(300)}>
        {range(PIECES).map((i) => <li key={i} className={cn("h-[1em] rounded-[3px] border", i < ERROR.pieces ? "border-keyword bg-keyword" : "border-control-border")} />)}
      </ul>
    </div>
  );
  if (at === 6) return <Found title="Typed as “error 781”" rows={results("word")} />;
  if (at === 7) return (
    <div className={cn(WIDE, "flex flex-col gap-[1em]")}>
      <Title>Say the keyword list gets less weight</Title>
      {([["Vector search", "1", "border-meaning", "text-meaning"], ["Keyword search", "0.5", "border-keyword", "text-keyword"]] as const).map(([name, weight, edge, ink], i) => (
        <section key={name} className={cn("sc-in border-t-2 pt-[0.5em]", edge)} style={wait(i * 300)}>
          <p className={cn("font-semibold", ink)}>{name}</p>
          <p className="text-[1.3em] font-semibold tabular-nums"><Mark>{weight}</Mark> × 1 ÷ (60 + rank)</p>
        </section>
      ))}
    </div>
  );
  if (at === 11) return (
    <div className={WIDE}>
      <Title>Plain questions: right page in the top 3</Title>
      <Bars label="9em" room="4.5em" thick="1.8em" gap="0.9em" step={250} rows={([["Vector search", WEIGHTED.vector], ["Hybrid, weight 1", WEIGHTED.same], ["Hybrid, weight 0.5", WEIGHTED.half]] as const).map(([label, n]) => ({ label, value: n / WEIGHTED.n, text: `${n} of ${WEIGHTED.n}` }))} />
    </div>
  );
  if (at === 8) return (
    <ul className={cn(WIDE, "flex flex-col gap-[0.8em]")}>
      {([["E-781", ["e", "781"]], ["E781", ["e", "781"]], ["error 781", ["error", "781"]]] as const).map(([text, words], i) => <Cut key={text} who="Cut into letters and number" text={text} words={[...words]} mark="781" ms={i * 300} />)}
    </ul>
  );
  if (at === 9) return (
    <div>
      <Found title="Hybrid search, after the repair" rows={AFTER} thin />
      <p className="sc-fade mt-[0.4em] text-center font-semibold text-keyword" style={wait(700)}>Keyword search alone: {REPAIRED.keyword} of {TYPED.written.n} in all {REPAIRED.ways}</p>
    </div>
  );
  return (
    <div className={cn(WIDE, "flex flex-col items-center gap-[0.8em]")}>
      <div className="sc-in"><Word hit>781</Word></div>
      <div className="grid w-full grid-cols-2 gap-[0.8em]">
        <div className="sc-in" style={wait(250)}><Paper tag="An error code">E-<Mark>781</Mark></Paper></div>
        <div className="sc-in" style={wait(500)}><Paper tag="A price">Total: <Mark>781</Mark> rupees</Paper></div>
      </div>
    </div>
  );
}
