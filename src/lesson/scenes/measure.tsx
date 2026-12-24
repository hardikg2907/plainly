import model from "@/data/model.json";
import { data, mrr, placeOf, recall, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Dots, Frame, Mark, Note, Paper, range, Reply, wait } from "./shapes";
import { piles } from "./rag";

const text = (i: number) => data.questions[i]!.question;
/** Real questions that make one of the two searches look good. */
const LIKED = { old: [2, 3, 7], fresh: [17, 37, 22] };
const SET = [0, 4, 8, 11, 37, 3];
export function Examples({ at }: { at: number }) {
  if (at === 2) return (
    <div>
      <p className="mb-1 grid grid-cols-[1.5fr_1fr] gap-3 border-b-2 border-foreground pb-1 text-[15px] font-semibold"><span>Question from a customer</span><span>Right page</span></p>
      <ul>
        {SET.map((q, i) => <li key={q} className="sc-in grid grid-cols-[1.5fr_1fr] gap-3 border-b py-1.5" style={wait(i * 150)}><span className="font-serif text-[16px] leading-snug">{text(q)}</span><span className="text-[15px]">{titleOf[data.questions[q]!.page]}</span></li>)}
      </ul>
      <Note className="mt-2">Six of our {data.questions.length} test questions. We wrote them ourselves, because Deskly is a made-up shop.</Note>
    </div>
  );
  const side = (name: string, qs: number[], method: "meaning" | "position", ms: number) => (
    <section className="sc-in" style={wait(ms)}>
      <h3 className="border-b-2 border-foreground pb-1 text-[15px] font-semibold">{name}</h3>
      <ul>{qs.map((q, i) => <li key={q} className="sc-in flex gap-2 border-b py-2" style={wait(ms + 200 + i * 200)}><span className="font-semibold text-good">✓</span><span className="flex-1 font-serif text-[16px] leading-snug">{text(q)}</span><span className="text-[14px] text-muted-foreground">place {placeOf(method, q)}</span></li>)}</ul>
    </section>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-5 sm:grid-cols-2">
        {side("New: both searches, joined", LIKED.fresh, "position", 0)}
        {at === 1 ? side("Old: vector search", LIKED.old, "meaning", 0) : null}
      </div>
      <Note>Real results from Deskly’s two searches. We picked these questions on purpose.</Note>
    </div>
  );
}

const passes = (method: "meaning" | "position") => data.questions.map((_, i) => { const p = placeOf(method, i); return p > 0 && p <= 3; });
const old = passes("meaning"), fresh = passes("position");
const Grid = ({ name, list, ms = 0 }: { name: string; list: boolean[]; ms?: number }) => (
  <div className="sc-in" style={wait(ms)}>
    <p className="mb-1.5 flex items-baseline justify-between text-[15px]"><span>{name}</span><b className="font-serif text-[23px] leading-none">{list.filter(Boolean).length} of {list.length}</b></p>
    <span aria-hidden="true" className="grid grid-cols-[repeat(19,minmax(0,1fr))] gap-1">
      {list.map((ok, i) => <i key={i} className={cn("sc-in grid h-[22px] place-items-center rounded-[5px] border text-[12px] font-bold not-italic", ok ? "border-good bg-good-soft text-good" : "border-bad bg-bad-soft text-bad")} style={wait(ms + i * 35)}>{ok ? "✓" : "✕"}</i>)}
    </span>
  </div>
);
export function Run({ at }: { at: number }) {
  if (at === 0) return (
    <ul>
      {[0, 5].map((q, i) => {
        const p = placeOf("meaning", q), ok = p <= 3;
        return (
          <li key={q} className="sc-in border-b py-3" style={wait(i * 900)}>
            <p className="font-serif text-[19px]">{text(q)}</p>
            <p className="mt-1 text-[15px] text-muted-foreground">Right page: {titleOf[data.questions[q]!.page]}</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {range(5).map((k) => <span key={k} className={cn("grid size-8 place-items-center rounded-[6px] border text-[14px]", k < 3 ? "border-foreground" : "border-dashed text-muted-foreground", k + 1 === p && (ok ? "bg-good-soft font-bold text-good" : "bg-bad-soft font-bold text-bad"))}>{k + 1}</span>)}
              <span className={cn("sc-fade ml-2 text-[15px] font-semibold", ok ? "text-good" : "text-bad")} style={wait(400 + i * 900)}>{ok ? "✓ Place 1. It counts." : `✕ Place ${p}. It does not count.`}</span>
            </p>
          </li>
        );
      })}
      <li className="pt-2"><Note>The three boxes with a full line go to the model.</Note></li>
    </ul>
  );
  if (at === 3) return (
    <ul className="flex flex-col gap-2.5">
      {([["First", "1", 1], ["Second", "1/2", 1 / 2], ["Third", "1/3", 1 / 3], ["Fourth", "1/4", 1 / 4], ["Not found", "0", 0]] as const).map(([name, p, v], i) => (
        <li key={name} className="sc-in grid grid-cols-[90px_1fr_48px] items-center gap-3 text-[16px]" style={wait(i * 220)}><span>{name}</span><span aria-hidden="true" className="block h-5"><span className="sc-bar block h-full rounded-full bg-foreground" style={{ width: `${100 * v}%`, ...wait(100 + i * 220) }} /></span><b className="font-serif text-[21px]">{p}</b></li>
      ))}
      <li className="sc-in flex flex-wrap gap-x-6 border-t pt-2 text-[15px]" style={wait(1100)}><span>MRR of the old search: <b className="font-serif text-[21px]">{mrr("meaning").toFixed(2)}</b></span><span>MRR of the new search: <b className="font-serif text-[21px]">{mrr("position").toFixed(2)}</b></span></li>
      <li><Note>The average over all {data.questions.length} questions. We measured this.</Note></li>
    </ul>
  );
  return (
    <div className="flex flex-col gap-5">
      <Grid name={at === 1 ? "Vector search" : "Old: vector search"} list={old} />
      {at === 2 ? <Grid name="New: both searches, joined" list={fresh} /> : null}
      <Note>{at === 2 ? "Each number is a recall@3 score. " : ""}Each box is one test question. ✓ means that the right page was in the first three.</Note>
    </div>
  );
}

const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code") }, j = { plain: recall("position", "plain"), code: recall("position", "code") };
export const mixed = (r: typeof m, codes: number) => (1 - codes) * (r.plain.hits / r.plain.n) + codes * (r.code.hits / r.code.n);
export function Mix({ at }: { at: number }) {
  if (at === 3) return (
    <div className="flex flex-col gap-5">
      <Grid name="Old: plain questions" list={range(m.plain.n).map((i) => i < m.plain.hits)} />
      <Grid name="New: plain questions" list={range(j.plain.n).map((i) => i < j.plain.hits)} ms={400} />
      <Note>Each box is one plain question. The two searches are only {m.plain.hits - j.plain.hits} boxes apart.</Note>
    </div>
  );
  const codes = at === 2 ? 0.1 : m.code.n / (m.code.n + m.plain.n);
  const bars = [["Old: vector search", mixed(m, codes)], ["New: both, joined", mixed(j, codes)]] as const;
  const best = Math.max(...bars.map((b) => b[1]));
  const strip = (name: string, share: number, ms: number) => (
    <div className="sc-in" style={wait(ms)}>
      <p className="mb-1 text-[15px]">{name}</p>
      <p className="flex h-9 overflow-hidden rounded-[8px] border-[1.5px] border-foreground text-[14px]">
        <span className="grid place-items-center overflow-hidden whitespace-nowrap" style={{ width: `${100 * (1 - share)}%` }}>plain {Math.round(100 * (1 - share))}%</span>
        <span className="grid place-items-center overflow-hidden border-l-[1.5px] border-foreground bg-accent whitespace-nowrap" style={{ width: `${100 * share}%` }}>{share > 0.2 ? "codes " : ""}{Math.round(100 * share)}%</span>
      </p>
    </div>
  );
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        {bars.map(([name, v]) => (
          <div key={name}>
            <p className="mb-1 flex items-baseline justify-between text-[15px]"><span className={cn(v === best && "font-semibold")}>{name}{v === best ? " ★ better" : ""}</span><b className="font-serif text-[23px] leading-none tabular-nums">{Math.round(100 * v)}%</b></p>
            <span aria-hidden="true" className="block h-4 overflow-hidden rounded-full bg-muted"><span className="sc-soft block h-full w-full origin-left rounded-full bg-foreground" style={{ transform: `scaleX(${v})` }} /></span>
          </div>
        ))}
      </div>
      {at >= 1 ? <div className="flex flex-col gap-3">{strip("Our test set", m.code.n / (m.code.n + m.plain.n), 0)}{strip("If 1 of 10 customers asks about a code", 0.1, 450)}</div> : null}
      <Note>{at === 0 ? "Right page in the first three, for the whole test set." : at === 1 ? "The test results are measured. The mix of the customers is made up." : "The same results, now with this mix."}</Note>
    </div>
  );
}

export function Answers({ at }: { at: number }) {
  if (at === 2) return (
    <ol className="flex flex-col gap-2.5">
      {["You change something: the pieces, the search, the model or the prompt", "You run the search test and the answer test", "You look at each group of questions, and then you decide", "A customer finds a mistake, and it becomes a new test question"].map((t, i) => (
        <li key={t} className="sc-in flex items-center gap-3 rounded-[10px] border-[1.5px] border-foreground px-4 py-2.5" style={wait(i * 300)}><b className="font-serif text-[23px] leading-none">{i + 1}</b><span className="font-serif text-[17px] leading-snug">{t}</span></li>
      ))}
      <li><Note>Then it starts again with the next change.</Note></li>
    </ol>
  );
  return (
    <div className="grid items-start gap-5 sm:grid-cols-2">
      <Frame name="Prompt"><Paper title="Refund policy">Opened headphones and earbuds: <Mark>14 days</Mark>. All other opened items: 30 days.</Paper><p className="mt-2 text-[15px] font-semibold text-good">✓ Search did its job.</p></Frame>
      {at === 0 ? <div><Dots per={8} piles={[{ key: "14", label: "14 days", tone: "ok" }, { key: "30", label: "30 days", tone: "bad" }]} states={[{ "14": piles(model.page)["14"], "30": piles(model.page)["30"] }]} /><Note className="mt-3">The {model.runs} answers from lesson 2, with the right page in the prompt.</Note></div> : (
        <div className="flex flex-col gap-3">
          <div className="sc-in"><Reply>“You have <Mark>30 days</Mark> to return them.”</Reply></div>
          <p className="sc-in text-[15px]" style={wait(400)}>Is “30 days for earbuds” on the page?</p>
          <p className="sc-stamp w-fit rounded-md border-[1.5px] border-bad px-2.5 py-0.5 text-[15px] font-semibold text-bad" style={wait(900)}>✕ No. The answer fails.</p>
        </div>
      )}
    </div>
  );
}
