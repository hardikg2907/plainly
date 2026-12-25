import model from "@/data/model.json";
import { change } from "@/lib/measured";
import { data, mrr, placeOf, recall, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Bars, Dots, Frame, Mark, Note, now, Paper, range, Reply, Say, Ticks, Title, wait } from "./shapes";
import { piles } from "./rag";

const text = (i: number) => data.questions[i]!.question;
/** Real questions that make one of the two searches look good. */
const LIKED = { old: [2, 3, 7], fresh: [17, 37, 22] };
const SET = [0, 4, 8, 11, 37, 3];
export function Examples({ at }: { at: number }) {
  if (at === 2) return (
    <div>
      <p className="grid grid-cols-[1.5fr_1fr] gap-[1em] border-b-[1.5px] border-muted-foreground pb-[0.5em] font-semibold"><span>Question from a customer</span><span>Right page</span></p>
      <ul>
        {SET.map((q, i) => <li key={q} className="sc-in grid grid-cols-[1.5fr_1fr] gap-[1em] border-b py-[0.6em]" style={wait(i * 150)}><span>{text(q)}</span><span className="font-medium">{titleOf[data.questions[q]!.page]}</span></li>)}
      </ul>
      <Note className="mt-[1em]">Six of our {data.questions.length} test questions. We wrote them ourselves, because Deskly is a made-up shop.</Note>
    </div>
  );
  const side = (name: string, qs: number[], method: "meaning" | "position") => (
    <section className="sc-in">
      <h3 className={cn("border-b-2 pb-[0.4em] font-semibold", method === "meaning" ? "border-meaning text-meaning" : "border-foreground")}>{name}</h3>
      <ul>{qs.map((q, i) => <li key={q} className="sc-in border-b py-[0.7em]" style={wait(200 + i * 200)}><p>{text(q)}</p><Say tone="ok" className="t-small mt-[0.15em]">place {placeOf(method, q)}</Say></li>)}</ul>
    </section>
  );
  return (
    <div className="flex flex-col gap-[1.2em]">
      <div className="grid gap-[1.6em] @lg:grid-cols-2">
        {side("New: both searches, joined", LIKED.fresh, "position")}
        {at === 1 ? <div data-now>{side("Old: vector search", LIKED.old, "meaning")}</div> : null}
      </div>
      <Note>Real results from Deskly’s two searches. We picked these questions on purpose.</Note>
    </div>
  );
}

const passes = (method: "meaning" | "position") => data.questions.map((_, i) => { const p = placeOf(method, i); return p > 0 && p <= 3; });
const old = passes("meaning"), fresh = passes("position");
const Grid = ({ name, list, ms = 0 }: { name: string; list: boolean[]; ms?: number }) => (
  <div className="sc-in" style={wait(ms)}>
    <p className="mb-[0.6em] flex items-baseline justify-between"><span className="font-medium">{name}</span><b className="text-[1.4em] leading-none font-semibold">{list.filter(Boolean).length} of {list.length}</b></p>
    <Ticks list={list} columns={Math.min(19, list.length)} ms={ms} />
  </div>
);
export function Run({ at }: { at: number }) {
  if (at === 0) return (
    <div>
      <ul>
        {[0, 5].map((q, i) => {
          const p = placeOf("meaning", q), ok = p <= 3;
          return (
            <li key={q} className={cn("sc-in py-[1.1em]", i ? "border-t" : "pt-0")} style={wait(i * 900)}>
              <p className="text-[1.15em] font-medium">{text(q)}</p>
              <Note className="mt-[0.2em]">Right page: {titleOf[data.questions[q]!.page]}</Note>
              <div className="mt-[0.7em] flex flex-wrap items-center gap-[0.4em]">
                {range(5).map((k) => <span key={k} className={cn("grid size-[2.2em] place-items-center rounded-md border font-medium", k < 3 ? "border-muted-foreground bg-card" : "border-dashed border-control-border text-muted-foreground", k + 1 === p && (ok ? "border-good bg-good-soft font-bold text-good" : "border-solid border-bad bg-bad-soft font-bold text-bad"))}>{k + 1}</span>)}
                <Say tone={ok ? "ok" : "bad"} className="ml-[0.6em]" ms={400 + i * 900}>{ok ? "Place 1. It counts." : `Place ${p}. It does not count.`}</Say>
              </div>
            </li>
          );
        })}
      </ul>
      <Note>The first three boxes go to the model.</Note>
    </div>
  );
  if (at === 3) return (
    <div>
      <Title>Points for the place of the right page</Title>
      <Bars label="5em" room="2.8em" thick="1.7em" gap="0.7em" step={220} rows={([["First", "1", 1], ["Second", "1/2", 1 / 2], ["Third", "1/3", 1 / 3], ["Fourth", "1/4", 1 / 4], ["Not found", "0", 0]] as const).map(([label, p, value]) => ({ label, value, text: p }))} />
      <div className="sc-in mt-[1.5em] grid grid-cols-2 gap-[1.2em] border-t pt-[1em]" style={wait(1100)}>
        {([["MRR of the old search", mrr("meaning")], ["MRR of the new search", mrr("position")]] as const).map(([name, v]) => <p key={name}><b className="block text-[1.9em] leading-tight font-semibold">{v.toFixed(2)}</b>{name}</p>)}
      </div>
      <Note className="mt-[0.9em]">The average over all {data.questions.length} questions. We measured this.</Note>
    </div>
  );
  return (
    <div className="flex flex-col gap-[1.6em]">
      <Title className="!mb-0">Right page in the first three</Title>
      <Grid name={at === 1 ? "Vector search" : "Old: vector search"} list={old} />
      {at === 2 ? <div data-now><Grid name="New: both searches, joined" list={fresh} /></div> : null}
      <Note>{at === 2 ? "Each number is a recall@3 score. " : ""}Each box is one test question. A tick means that the right page was in the first three.</Note>
    </div>
  );
}

const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code") }, j = { plain: recall("position", "plain"), code: recall("position", "code") };
const mixed = (r: typeof m, codes: number) => (1 - codes) * (r.plain.hits / r.plain.n) + codes * (r.code.hits / r.code.n);
const moved = change("meaning", "position");
export function Mix({ at }: { at: number }) {
  if (at === 3) return (
    <div className="flex flex-col gap-[1.6em]">
      <Title className="!mb-0">Plain questions only</Title>
      <Grid name="Old: vector search" list={range(m.plain.n).map((i) => i < m.plain.hits)} />
      <Grid name="New: both searches, joined" list={range(j.plain.n).map((i) => i < j.plain.hits)} ms={400} />
      <Note>Each box is one plain question. The two searches are only {m.plain.hits - j.plain.hits} boxes apart.</Note>
    </div>
  );
  const codes = at === 2 ? 0.1 : m.code.n / (m.code.n + m.plain.n);
  const bars = [["Old: vector search", mixed(m, codes), "old"], ["New: both, joined", mixed(j, codes), "new"]] as const;
  const best = Math.max(...bars.map((b) => b[1]));
  const strip = (name: string, share: number, ms: number) => (
    <div className="sc-in" style={wait(ms)}>
      <p className="mb-[0.35em] font-medium">{name}</p>
      <div className="flex h-[2.2em] gap-[2px] font-medium">
        <span className="grid place-items-center overflow-hidden rounded-l-md bg-track whitespace-nowrap" style={{ width: `${100 * (1 - share)}%` }}>plain {Math.round(100 * (1 - share))}%</span>
        <span className="grid place-items-center overflow-hidden rounded-r-md bg-foreground whitespace-nowrap text-background" style={{ width: `${100 * share}%` }}>{share > 0.2 ? "codes " : ""}{Math.round(100 * share)}%</span>
      </div>
    </div>
  );
  return (
    <div>
      <Title>{at === 2 ? "Right page in the first three, for the customers" : "Right page in the first three"}</Title>
      <Bars glide label="8.8em" room="8em" gap="0.8em" thick="2.1em" rows={bars.map(([label, value, id]) => ({
        id, label, value, strong: value === best, tone: id === "old" ? "meaning" as const : "ink" as const,
        text: <>{Math.round(100 * value)}%{value === best ? <Say tone="ok" className="ml-[0.7em]">higher</Say> : null}</>,
      }))} />
      {at >= 1 ? <div {...now(at === 1)} className="mt-[1.6em] flex flex-col gap-[0.9em]">{strip("Our test set", m.code.n / (m.code.n + m.plain.n), 0)}{strip("If 1 of 10 customers asks about a code", 0.1, 450)}</div> : null}
      <Note className="mt-[1.2em]">{at === 0 ? `For the whole test set. We measured this. ${moved.better} questions got better and ${moved.worse} got worse, and that can be luck.` : at === 1 ? "The test results are measured. The mix of the customers is made up." : "The same results, now with this mix."}</Note>
    </div>
  );
}

export function Answers({ at }: { at: number }) {
  if (at === 2) return (
    <div>
      <ol className="flex flex-col gap-[0.7em]">
        {["You change something: the pieces, the search, the model or the prompt", "You run the search test and the answer test", "You look at each group of questions, and then you decide", "A customer finds a mistake, and it becomes a new test question"].map((t, i) => (
          <li key={t} className="sc-in flex items-center gap-[1em] rounded-lg border bg-card px-[1.1em] py-[0.8em]" style={wait(i * 300)}><b className="text-[1.4em] leading-none font-semibold text-muted-foreground">{i + 1}</b><span className="font-medium">{t}</span></li>
        ))}
      </ol>
      <Note className="mt-[1em]">Then it starts again with the next change.</Note>
    </div>
  );
  return (
    <div className="grid items-start gap-[1.4em] @lg:grid-cols-2">
      <Frame id="prompt"><Paper title="Refund policy">Opened headphones and earbuds: <Mark>14 days</Mark>. All other opened items: 30 days.</Paper><p className="mt-[0.8em]"><Say tone="ok">Search did its job.</Say></p></Frame>
      {at === 0 ? <div><Dots per={6} piles={[{ key: "14", label: "14 days", tone: "ok" }, { key: "30", label: "30 days", tone: "bad" }]} states={[{ "14": piles(model.page)["14"], "30": piles(model.page)["30"] }]} /><Note className="mt-[1em]">The {model.runs} answers from lesson 2, with the right page in the prompt.</Note></div> : (
        <div data-now className="flex flex-col items-start gap-[1em]">
          <div className="sc-in text-[1.1em]"><Reply>“You have <Mark>30 days</Mark> to return them.”</Reply></div>
          <p className="sc-in" style={wait(400)}>Is “30 days for earbuds” on the page?</p>
          <p className="sc-stamp rounded-md border-[1.5px] border-bad px-[0.7em] py-[0.2em]" style={wait(900)}><Say tone="bad">No. The answer fails.</Say></p>
        </div>
      )}
    </div>
  );
}
