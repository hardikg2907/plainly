import { ArrowDownIcon } from "lucide-react";
import { createElement, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BALL, BELOW_ZERO, DIVIDED, DOUBTS, HOT, HOT_BE, KEPT, LIMIT, LISTED, PICKS, PIECES, QUESTIONS, RARE, RIGHT, SAMPLE, SHARPEN, SOFT, SOFT_SQUARES, SOFT_TOTAL, STRIP, TOP_K, TRIES, TRUST, WHOLE, WORDS, DOUBLE_LOGITS, MARKS } from "./model-deep.data";
import { Ask, Bars, Formula, Frame, Mark, Note, now, Paper, range, Reply, Say, Ticks, wait } from "./shapes";

/** These pictures have few parts, so they are drawn larger beside the words. */
const BOX = "mx-auto w-full max-w-[32em] min-[900px]:text-[1.3em]";
const TEMPERATURE = ["", "Temperature 0.5", "Temperature 0.5", "Temperature 2", "Temperature 2"];

/** The next question asks for these, so the picture does not say them. */
const asked = (at: number, row: number) => at === 2 && row > 0;

export function Sharpen({ at }: { at: number }) {
  return (
    <div className={BOX}>
      <p className="min-h-[1.6em] font-semibold">{TEMPERATURE[at]}</p>
      <ul className="mt-[0.6em] flex flex-col gap-[1.1em] max-[899px]:gap-[0.6em]">
        {SHARPEN[at]!.map((r, i) => (
          <li key={WORDS[i]}>
            <p className="flex items-baseline justify-between gap-[0.8em]">
              <b className="font-semibold">{WORDS[i]}</b>
              <span key={at} className="sc-fade text-[1.45em] whitespace-nowrap max-[899px]:text-[1.2em]" style={wait(i * 120)}>{asked(at, i) ? "?" : <>{r.calc} <b className="font-semibold">{r.value}</b></>}</span>
            </p>
            <div aria-hidden="true" className={cn("sc-bar mt-[0.25em] h-[1.1em] overflow-hidden rounded-[2px] bg-track max-[899px]:h-[0.7em]", (r.bar === null || asked(at, i)) && "invisible")}>
              <div className="sc-soft h-full origin-left bg-foreground" style={{ transform: `scaleX(${r.bar ?? 0})` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const minus = (n: number) => String(n).replace("-", "−");
const CELL = "py-[0.45em] pr-[1em] last:pr-0 max-[899px]:py-[0.25em] max-[899px]:pr-[0.6em]";
const HEAD = "t-small border-b border-muted-foreground pb-[0.3em] pr-[1em] text-left font-medium text-muted-foreground last:pr-0";

export function Scores({ at }: { at: number }) {
  return (
    <div className={BOX}>
      <p className="mb-[0.8em] text-[1.1em] font-medium">Your lamp will …</p>
      <table className="w-full text-left text-[1.2em] max-[899px]:text-[1em]">
        <thead><tr><th className={HEAD}>token</th><th className={HEAD}>logit</th><th className={HEAD}>{at ? `logit ÷ total ${DIVIDED[0]!.total}` : ""}</th></tr></thead>
        <tbody>
          {DIVIDED.map((d, i) => {
            const broken = d.share > 100 || d.share < 0;
            return (
              <tr key={d.word} className="sc-in" style={wait(i * 120)}>
                <td className={cn(CELL, "font-semibold")}>{d.word}</td>
                <td className={CELL}>{minus(d.score)}</td>
                <td className={cn(CELL, "w-[55%]")}>
                  {at ? (
                    <span className="sc-fade flex flex-wrap items-center gap-x-[0.7em]" style={wait(150 + i * 200)}>
                      <b className={cn("font-semibold", broken && "line-through decoration-2")}>{minus(d.share)}%</b>
                      {broken ? <Say tone="bad">impossible</Say> : null}
                    </span>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** React's types do not know the parts of a MathML table. */
const math = (tag: "mtable" | "mtr" | "mtd", props: object, ...children: ReactNode[]) => createElement(tag, props, ...children);
const cell = (child: ReactNode) => math("mtd", { className: "px-[0.3em] py-[0.15em]" }, child);
const power = <msup><mi>e</mi><mrow><mtext>logit</mtext><mo>÷</mo><mi>T</mi></mrow></msup>;

function SoftmaxFormula() {
  const [be, arrive, ship] = SOFT.map((s) => s.raised);
  return (
    <div className="sc-in">
      <Formula className="pb-[0.15em] max-[899px]:text-[1.1em]" say={`The formula: the probability of a token is e to the power of its logit divided by T, divided by the sum of this for all tokens. For “be” in the example: ${be} divided by ${be} plus ${arrive} plus ${ship}.`}>
        {math("mtable", { displaystyle: "true" },
          math("mtr", {}, cell(<mtext>probability</mtext>), cell(<mo>=</mo>), cell(<mfrac>{power}<mrow><mtext>sum of&#160;</mtext>{power}</mrow></mfrac>)),
          math("mtr", {}, cell(<mtext>be</mtext>), cell(<mo>=</mo>), cell(<mfrac><mn>{be}</mn><mrow><mn>{be}</mn><mo>+</mo><mn>{arrive}</mn><mo>+</mo><mn>{ship}</mn></mrow></mfrac>)),
        )}
      </Formula>
      <Note className="mt-[0.6em] text-center">T is the temperature, here 1. The sum is over all tokens.</Note>
    </div>
  );
}

const POWER = ["²", "¹", "⁰"], DOUBLED = ["⁴", "²", "⁰"];

/** Squaring a probability squares its result and the total, and the total is the same for every token. */
function Squared() {
  return (
    <div className={BOX}>
      <ul className="flex flex-col gap-[0.8em] text-[1.25em] max-[899px]:text-[1.05em]">
        {SOFT.map((s, i) => (
          <li key={s.word} className="sc-in flex flex-wrap items-baseline gap-x-[0.7em]" style={wait(i * 250)}>
            <b className="w-[3.6em] font-semibold">{s.word}</b>
            <span className="whitespace-nowrap">({s.raised} ÷ {SOFT_TOTAL})² = {s.raised}² ÷ <Mark>{SOFT_TOTAL}²</Mark></span>
          </li>
        ))}
      </ul>
      <p className="sc-fade mt-[1em] font-medium" style={wait(900)}><Mark>{SOFT_TOTAL}²</Mark> is the same for every token.</p>
    </div>
  );
}

/** The same probability of “be” at temperature 0.5, from both sides. */
function Ends() {
  const ways = [{ name: "Squared probabilities", ...SOFT_SQUARES }, { name: "Logits ÷ 0.5", ...DOUBLE_LOGITS }];
  return (
    <div className={BOX}>
      <ul className="flex flex-col gap-[1.2em]">
        {ways.map((w, i) => (
          <li key={w.name} className="sc-in" style={wait(i * 500)}>
            <p className="text-muted-foreground">{w.name}, for “be”</p>
            <p className="text-[1.4em] whitespace-nowrap">{w.be} ÷ {w.total} = <b className="font-semibold">{w.share}</b></p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Softmax({ at }: { at: number }) {
  if (at === 9) return <Ends />;
  if (at === 5) return <div className={BOX}><SoftmaxFormula /></div>;
  if (at === 7) return <Squared />;
  if (at === 8) return (
    <div className={BOX}>
      <table className="w-full text-left text-[1.2em] max-[899px]:text-[1em]">
        <thead><tr><th className={HEAD}>token</th><th className={HEAD}>logit</th><th className={HEAD}>temperature 0</th></tr></thead>
        <tbody>
          {SOFT.map((s, i) => (
            <tr key={s.word} className="sc-in" style={wait(i * 120)}>
              <td className={cn(CELL, "font-semibold")}>{s.word}</td>
              <td className={CELL}>{i ? s.score : <Mark>{s.score}</Mark>}</td>
              <td className={cn(CELL, "w-[50%] font-semibold")}>{i ? "never taken" : "taken every time"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  const temperature = at >= 4;
  const middle = temperature ? "logit ÷ 0.5" : at >= 1 ? "e to the logit" : "";
  const last = at === 6 ? "e to the new logit" : at === 3 ? "probability" : "";
  return (
    <div className={BOX}>
      <table className="w-full text-left text-[1.2em] max-[899px]:text-[1em]">
        <thead><tr><th className={HEAD}>token</th><th className={HEAD}>logit</th><th className={HEAD}>{middle}</th><th className={HEAD}>{last}</th></tr></thead>
        <tbody>
          {SOFT.map((s, i) => (
            <tr key={s.word} className="sc-in" style={wait(i * 120)}>
              <td className={cn(CELL, "font-semibold")}>{s.word}</td>
              <td className={CELL}>{s.score}</td>
              <td className={cn(CELL, "w-[32%] whitespace-nowrap")}>
                {middle ? <span key={middle} className="sc-fade" style={wait(150 + i * 200)}>{temperature ? <b className="font-semibold">{s.score * 2}</b> : <>e{POWER[i]} = <b className="font-semibold">{s.raised}</b></>}</span> : null}
              </td>
              <td className={cn(CELL, "w-[36%]")}>
                {at === 3 && i === 1 ? <span className="sc-fade block" style={wait(500)}>{s.raised} ÷ {SOFT_TOTAL}<b className="block font-semibold">about {s.about}</b></span> : null}
                {at === 6 ? <span className="sc-fade whitespace-nowrap" style={wait(300 + i * 200)}>e{DOUBLED[i]} = e{POWER[i]} × e{POWER[i]}</span> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-[0.9em] min-h-[3.4em]">
        {at === 2 ? (
          <ul className="flex flex-wrap gap-[0.6em]">
            {BELOW_ZERO.map((b, i) => <li key={b.score} className="sc-in rounded-lg border bg-card px-[0.7em] py-[0.3em] whitespace-nowrap" style={wait(i * 200)}>e to {minus(b.score)} is <b className="font-semibold">{b.raised}</b></li>)}
          </ul>
        ) : null}
        {at === 3 ? <p className="sc-fade font-medium">Total: <b className="font-semibold">{SOFT_TOTAL}</b></p> : null}
      </div>
    </div>
  );
}

/** With `ms`, a part grows into its place after that time. */
interface Part { key: string; size: number; className: string; ms?: number }
/** A strip from 0 to 1. Each part is as wide as its chance, and it moves and shrinks without a new layout. */
function Band({ parts, say, children }: { parts: Part[]; say: string; children?: ReactNode }) {
  return (
    <div role="img" aria-label={say} className="relative h-[3.4em] overflow-hidden rounded-lg bg-track max-[899px]:h-[2.6em]">
      {parts.map((p, i) => (
        <span key={p.key} className="sc-soft absolute inset-0 origin-left" style={{ transform: `translateX(${100 * parts.slice(0, i).reduce((a, x) => a + x.size, 0)}%) scaleX(${p.size})` }}>
          {/* The growth is inside, because an animation would replace the transform that gives the part its place. */}
          <span className={cn("block h-full", p.className, p.ms !== undefined && "sc-rise")} style={p.ms === undefined ? undefined : wait(p.ms)} />
        </span>
      ))}
      {/* A gap between two parts, so they differ without colour. */}
      {parts.slice(1).map((p, i) => <span key={p.key} className="sc-soft pointer-events-none absolute inset-0" style={{ transform: `translateX(${100 * parts.slice(0, i + 1).reduce((a, x) => a + x.size, 0)}%)` }}><span className="block h-full w-[2px] bg-panel" /></span>)}
      {children}
    </div>
  );
}
const SHADE = ["bg-foreground/55", "bg-foreground/32", "bg-foreground/14"];

export function Strip({ at }: { at: number }) {
  return (
    <div className={BOX}>
      <ul className="mb-[0.5em] flex">
        {STRIP.map((s) => <li key={s.word} className="leading-tight" style={{ width: `${100 * s.chance}%` }}><b className="block font-semibold">{s.word}</b><span className="text-muted-foreground">{s.chance}</span></li>)}
      </ul>
      <div className="relative">
        <Band say="A strip from 0 to 1: “be” up to 0.7, “arrive” up to 0.9, and “ship” up to 1." parts={STRIP.map((s, i) => ({ key: s.word, size: s.chance, className: SHADE[i]! }))} />
        {at === 1 ? <span aria-hidden="true" className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${100 * BALL}%` }}><i className="sc-drop block size-[1.4em] rounded-full border-2 border-panel bg-foreground" style={wait(200)} /></span> : null}
      </div>
      <div aria-hidden="true" className="t-small relative h-[1.8em] text-muted-foreground">
        {[0, 0.7, 0.9, 1].map((x) => <span key={x} className={cn("absolute top-[0.3em]", x === 1 ? "-translate-x-full" : x ? "-translate-x-1/2" : "")} style={{ left: `${100 * x}%` }}>{x}</span>)}
      </div>
      <p className="mt-[0.8em] min-h-[1.6em] text-center font-medium">{at === 1 ? <span className="sc-fade" style={wait(500)}>Random number: <b className="font-semibold">{BALL}</b> → “{STRIP[0]!.word}”</span> : null}</p>
    </div>
  );
}

export function Exam({ at }: { at: number }) {
  const marks = at ? MARKS[at - 1]! : null;
  return (
    <div className={BOX}>
      <p className="mb-[0.8em] min-h-[1.6em] font-semibold">{marks ? <span key={at} className="sc-fade">Temperature {at - 1}: {at === 1 ? RIGHT.cold : RIGHT.warm} right of {TRIES * QUESTIONS.length}</span> : null}</p>
      <ul className="flex flex-col gap-[0.8em] max-[899px]:gap-[0.45em]">
        {QUESTIONS.map((q, i) => (
          <li key={q} className="sc-in" style={wait(i * 120)}>
            <p className="leading-snug font-medium">{q}</p>
            {marks ? (
              <div role="img" aria-label={`${marks[i]} of ${TRIES} right`} className="mt-[0.25em] text-[0.6em]"><Ticks list={range(TRIES).map((n) => n < marks[i]!)} columns={TRIES} step={8} /></div>
            ) : <span aria-hidden="true" className="mt-[0.25em] flex gap-[0.22em]">{range(TRIES).map((n) => <i key={n} className="size-[0.6em] rounded-full border-[1.5px] border-muted-foreground" />)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The good words, and then very many thin parts. The sizes are a sketch. */
const CROWD = 44;
const crowd = (): Part[] => [
  ...STRIP.map((s, i) => ({ key: s.word, size: s.chance * 0.18, className: SHADE[i]! })),
  ...range(CROWD).map((n) => ({ key: `rare-${n}`, size: 0.82 / CROWD, className: n % 2 ? "bg-keyword/70" : "bg-keyword/40", ms: n * 16 })),
];
const Legend = ({ mark, children }: { mark: string; children: ReactNode }) => <li className="flex items-center gap-[0.55em] font-medium"><i aria-hidden="true" className={cn("block size-[0.8em] shrink-0", mark)} />{children}</li>;

const RATIO = [{ name: "At temperature 1", times: RARE.before }, { name: "At temperature 2", times: RARE.after }];

export function Rare({ at }: { at: number }) {
  if (at === 0) return (
    <div className={cn(BOX, "flex flex-col gap-[0.9em]")}>
      <div className="sc-in"><Ask>What is the capital of Nepal?</Ask></div>
      <div className="sc-in self-end" style={wait(300)}><Reply tone="bad" className="leading-relaxed break-all"><Mark>{SAMPLE.slice(0, 4)}</Mark>{SAMPLE.slice(4)}</Reply></div>
      <Note>At temperature 2, any token can win.</Note>
    </div>
  );
  if (at === 1) return (
    <div className={BOX}>
      <p className="font-medium"><b className="font-semibold">be</b> has {RARE.be}%. A strange token has {RARE.rare}%.</p>
      <ul className="mt-[1.2em] flex flex-col gap-[1em]">
        {RATIO.map((r, i) => (
          <li key={r.name} className="sc-in" style={wait(i * 600)}>
            <p className="text-muted-foreground">{r.name}, “be” is</p>
            <p className="text-[1.5em] leading-snug"><b className="font-semibold">{r.times} times</b> as likely</p>
          </li>
        ))}
      </ul>
    </div>
  );
  if (at === 2) return (
    <div className={BOX}>
      <Band say="A sketch of the strip: the good tokens get little of it, and very many thin parts take most of it." parts={crowd()} />
      <ul className="mt-[1em] flex flex-col gap-[0.3em]">
        <Legend mark="rounded-[2px] bg-foreground/35">The good tokens</Legend>
        <Legend mark="rounded-[2px] bg-keyword/70">Very many strange tokens, each one thin</Legend>
      </ul>
    </div>
  );
  if (at === 3) return (
    <div className={BOX}>
      <p className="mb-[0.5em] font-medium"><b className="font-semibold">{LISTED[0]!.word}</b> {HOT_BE}, and {LISTED.length - 1} more tokens</p>
      <Band say={`A strip with ${LISTED.length} tokens at temperature 2. “${LISTED[0]!.word}” fills ${HOT_BE} of it.`} parts={HOT.map((size, i) => ({ key: LISTED[i]!.word, size, className: i ? (i % 2 ? SHADE[1]! : SHADE[2]!) : SHADE[0]!, ms: i * 40 }))} />
      <Note className="mt-[0.8em]">Calculated for the {LISTED.length} likeliest tokens only.</Note>
    </div>
  );
  const others = PICKS.all - PICKS.be - PICKS.outside;
  return (
    <div className={BOX}>
      <p className="mb-[0.6em] font-medium">{PICKS.all} samples at temperature 2</p>
      <div aria-hidden="true" className="grid grid-cols-20 gap-[0.22em]">
        {range(PICKS.all).map((n) => <i key={n} className={cn("sc-fade aspect-square rounded-full", n < PICKS.be ? "bg-foreground" : n < PICKS.be + others ? "bg-foreground/30" : "border-[1.5px] border-keyword")} style={wait(n * 4)} />)}
      </div>
      <ul className="mt-[1em] flex flex-col gap-[0.3em]">
        <Legend mark="rounded-full bg-foreground">“{LISTED[0]!.word}”: {PICKS.be}</Legend>
        <Legend mark="rounded-full bg-foreground/30">The other {LISTED.length - 1} tokens: {others}</Legend>
        <Legend mark="rounded-full border-[1.5px] border-keyword">Not among the {LISTED.length}: {PICKS.outside}</Legend>
      </ul>
    </div>
  );
}

const percent = (x: number) => `${(100 * x).toFixed(1)}%`;
/** The words around the limit of top-p, each with the total up to it. */
const RUNNING = LISTED.slice(0, KEPT + 2).map((w, i) => ({ ...w, total: LISTED.slice(0, i + 1).reduce((a, x) => a + x.chance, 0) }));

export function Cut({ at }: { at: number }) {
  if (at < 2) return (
    <div className={BOX}>
      <p className="mb-[0.6em] min-h-[1.6em] font-semibold">{at ? "top-k 3" : ""}</p>
      <table className="w-full text-left text-[1.2em] max-[899px]:text-[1em]">
        <thead><tr><th className={HEAD}>token</th><th className={HEAD}>before</th><th className={HEAD}>{at ? `before ÷ ${TOP_K.total}` : ""}</th></tr></thead>
        <tbody>
          {TOP_K.rows.map((r, i) => (
            <tr key={r.word}>
              <td className={cn(CELL, "font-semibold")}>{r.word}</td>
              <td className={CELL}>{r.before}%</td>
              <td className={cn(CELL, "w-[45%] font-semibold")}>{at ? <span className="sc-fade" style={wait(i * 200)}>{r.after}</span> : null}</td>
            </tr>
          ))}
          {at ? null : <tr className="text-muted-foreground line-through"><td className={CELL} colSpan={3}>all other tokens</td></tr>}
        </tbody>
      </table>
    </div>
  );
  if (at === 2) return (
    <div className={BOX}>
      <table className="w-full text-left">
        <thead><tr><th className={HEAD}>token</th><th className={HEAD}>probability</th><th className={HEAD}>total so far</th><th className={HEAD}><span className="sr-only">kept</span></th></tr></thead>
        <tbody>
          {RUNNING.map((w, i) => (
            <tr key={w.word} className={cn("sc-in", i >= KEPT && "text-muted-foreground line-through")} style={wait(i * 180)}>
              <td className={cn(CELL, "font-semibold")}>{w.word}</td>
              <td className={CELL}>{percent(w.chance)}</td>
              <td className={cn(CELL, i === KEPT - 1 && "font-semibold")}>{percent(w.total)}</td>
              <td className={cn(CELL, "whitespace-nowrap")}>{i === KEPT - 1 ? <Say tone="ok">{Math.round(100 * LIMIT)}% reached</Say> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Note className="mt-[0.8em]">After “Your lamp will”. The crossed-out tokens are out. The totals use more digits than the table shows.</Note>
    </div>
  );
  const rows = [{ label: "Every token", value: RIGHT.hot }, { label: "top‑k 20 and top‑p 0.95", value: RIGHT.cut }, { label: "Temperature 0", value: RIGHT.cold }];
  return (
    <div className={BOX}>
      <p className="mb-[0.8em] font-medium">Right answers, of {TRIES * QUESTIONS.length}. The first two at temperature 2.</p>
      <Bars label="8.5em" room="3em" rows={rows.map((r) => ({ ...r, value: r.value / 100, text: r.value }))} />
    </div>
  );
}

export function Sure({ at }: { at: number }) {
  if (at === 0) return (
    <div className={BOX}>
      <div className="mb-[1em]"><Ask>What is the capital of Nepal?</Ask></div>
      <ul className="flex flex-wrap gap-[0.5em]">
        {PIECES.map((p, i) => (
          <li key={p.text} className="sc-in rounded-lg border bg-card px-[0.8em] py-[0.4em] text-center" style={wait(i * 200)}>
            <b className="block text-[1.4em] font-semibold">{p.text}</b><span className="text-muted-foreground">{(100 * p.chance).toFixed(2)}%</span>
          </li>
        ))}
      </ul>
      <p className="sc-in mt-[1.2em] text-[1.3em]" style={wait(1000)}>Multiplied: <b className="font-semibold">{WHOLE}</b></p>
    </div>
  );
  if (at === 3) return (
    <div className={BOX}>
      <p className="mb-[0.8em] font-medium">Right answers, by their probability</p>
      <Bars label="7em" room="4.5em" rows={TRUST.map((t, i) => ({ label: i ? "50% or less" : "Above 50%", value: t.right / t.of, text: `${t.right} of ${t.of}` }))} />
    </div>
  );
  return (
    <div className={cn(BOX, "flex flex-col gap-[1.4em]")}>
      {DOUBTS.map((d, i) => (
        <div key={d.answer} {...now(i === at - 1)} className={cn("min-h-[6.5em]", i >= at && "invisible")}>
          <p className="mb-[0.5em] leading-snug font-medium">{d.question}</p>
          {i < at ? <Bars label="9em" room="3.4em" thick="1.4em" rows={[{ label: <span className="break-words">“{d.answer}”</span>, value: d.percent / 100, text: `${d.percent}%` }]} /> : null}
          {i < at ? <p className="sc-fade mt-[0.3em]" style={wait(400)}><Say tone={d.right ? "ok" : "bad"}>{d.right ? "right" : "wrong"}</Say></p> : null}
        </div>
      ))}
    </div>
  );
}

/** The same answer for two customers, as the model wrote it at temperature 0. */
const SAME = "…shipped within 24 hours.";
const LOOP = "We are happy to help you.";
const Arrow = () => <ArrowDownIcon aria-hidden="true" className="mx-auto size-[1.3em] text-muted-foreground" />;

export function Why({ at }: { at: number }) {
  if (at === 0) return (
    <div className={BOX}>
      <p className="mb-[0.8em] font-medium">Your lamp will …</p>
      <Bars label="4.5em" room="9.5em" rows={WORDS.map((w, i) => ({ label: w, value: SHARPEN[0]![i]!.bar!, text: i ? SHARPEN[0]![i]!.value : `${SHARPEN[0]![i]!.value}, taken`, tone: i ? "quiet" : "ink", strong: !i }))} />
    </div>
  );
  if (at === 1) return (
    <div className={cn(BOX, "flex flex-col gap-[1.2em] max-[899px]:gap-[0.6em]")}>
      <div className="flex flex-col gap-[0.4em]">
        {["Customer 1", "Customer 2"].map((who, i) => (
          <div key={who} className="sc-in flex flex-wrap items-center justify-end gap-[0.6em]" style={wait(i * 300)}>
            <span className="text-muted-foreground">{who}</span><Reply>{SAME}</Reply>
          </div>
        ))}
        <p className="flex flex-wrap justify-end gap-x-[1em]"><Say tone="ok">good for a delivery time</Say><Say tone="bad">bad for a gift idea</Say></p>
      </div>
      <Paper tag="Say a long answer" className="sc-in">
        {[0, 1, 2].map((i) => <p key={i} className={cn(i && "line-through decoration-bad decoration-2")}>{LOOP}</p>)}
        <p className="mt-[0.4em]"><Say tone="bad">it repeats itself</Say></p>
      </Paper>
    </div>
  );
  return (
    <div className={cn(BOX, "flex flex-col gap-[0.6em] max-[899px]:gap-[0.3em]")}>
      <div className="sc-in rounded-lg border bg-card px-[0.95em] py-[0.6em]">
        <p className="t-small text-muted-foreground">Your call to the model</p>
        <p>prompt: “Your lamp will”</p>
        <p><Mark>temperature: 0.5</Mark></p>
      </div>
      {at === 2 ? <Note>Some newer models ignore the temperature.</Note> : (
        <>
          <Arrow />
          <p className="sc-in rounded-lg border bg-card px-[0.95em] py-[0.6em] text-center font-medium">A tool, such as Ollama or Hugging Face Transformers</p>
          <Arrow />
          <Frame id="model" className="sc-in !pb-[0.1em] [&>p]:justify-center" />
        </>
      )}
    </div>
  );
}
