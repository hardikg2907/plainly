import { change, coins, reranker } from "@/lib/measured";
import { data, keywords, placeOf, rank, recall, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { type Column, ResultList } from "../panels/result-list";
import { Ask, Bars, bodyOf, Frame, Mark, Mini, Note, now, Paper, range, Say, Title, wait } from "./shapes";

const CODE = 37; // E-781
const PARTS = 3; // How do I pay in parts?
const RIGHT = data.questions[CODE]!.page;
const kw = keywords("section");
const place = placeOf("meaning", CODE);
const vector = rank("meaning", CODE), keyword = rank("keyword", CODE), joined = rank("position", CODE);
const short = (id: string) => titleOf[id]!.replace("Error codes, ", "Codes: ");

// The lists were written by a script, so some lines pair a problem with an odd fix. The cards show only lines that make sense.
const FITS = [/bank did not|service is busy|page timed out.*(five minutes|support)/, /card has expired.*(another card|support)/, /field is empty.*(empty field|support)/, /address is not complete.*(empty field|support)/, /too large.*(smaller file|support)/, /session ended.*(Sign in|support)/, /in the past.*(date\.|support)/, /used before.*support/];
const lines = (id: string, code?: string) => {
  const all = bodyOf(id).split("\n").map((l) => l.replace(/^- /, ""));
  const good = all.filter((l) => FITS.some((f) => f.test(l)) && !/(bank|busy).*(field|card|date|file|Sign in)/.test(l));
  const own = all.filter((l) => code && l.startsWith(code));
  return { shown: [...new Set([...own, ...good])].slice(0, 3), left: all.length - Math.min(3, new Set([...own, ...good]).size) };
};
/** The other list with the most lines that make sense. */
const OTHER = data.pages.filter((p) => p.id.startsWith("errors-") && p.id !== RIGHT).map((p) => ({ id: p.id, left: lines(p.id).left })).sort((a, b) => a.left - b.left)[0]!.id;
const ListCard = ({ id, code, ms }: { id: string; code?: string; ms: number }) => (
  <div className="sc-in" style={wait(ms)}>
    <Paper tag="Help page" title={titleOf[id]}>
      <div className="mt-[0.4em] flex flex-col gap-[0.45em] text-[max(var(--smallest),0.94em)]">
        {lines(id, code).shown.map((l) => <p key={l}>{code && l.startsWith(code) ? <Mark>{l}</Mark> : l}</p>)}
        <p className="text-muted-foreground">… and {lines(id, code).left} more</p>
      </div>
    </Paper>
  </div>
);

// The best score of each error list for this question, on a line from 0 to 0.5.
const TOP = 0.5;
const strip = (() => {
  const best = new Map<string, number>();
  data.sets.section.chunks.forEach((c, i) => best.set(c.page, Math.max(best.get(c.page) ?? 0, data.sets.section.sims[CODE]![i]!)));
  const columns = new Map<number, number>();
  return [...best].map(([page, score]) => { const x = Math.round((score / TOP) * 60) / 60, n = columns.get(x) ?? 0; columns.set(x, n + 1); return { page, x, n, code: page.startsWith("errors") }; });
})();
const topThree = new Set(vector.slice(0, 3).map((h) => h.page));

export function Lists({ at }: { at: number }) {
  if (at < 2) return (
    <div className="flex flex-col gap-[1.1em]">
      <div className="text-[1.1em]"><Ask>{data.questions[CODE]!.question}</Ask></div>
      <div className="grid gap-[0.9em] @lg:grid-cols-2"><ListCard id={RIGHT} code="E-781" ms={150} />{at === 1 ? <div data-now><ListCard id={OTHER} ms={0} /></div> : null}</div>
      {at === 1 ? <div data-now><Note ms={400}>Two of the 24 lists. All of them look like this.</Note></div> : null}
    </div>
  );
  return (
    <div className="flex flex-col gap-[0.9em]">
      <Title className="!mb-0">How close each page is to “{data.questions[CODE]!.question}”</Title>
      <div>
        <div className="relative h-[8.2em] border-b-[1.5px] border-muted-foreground">
          {strip.map((d, i) => {
            const right = d.page === RIGHT;
            return <i key={d.page} className={cn("sc-drop absolute size-[0.72em] -translate-x-1/2 rounded-full", !d.code ? "bg-foreground/30" : at === 3 && right ? "bg-good outline-2 outline-offset-2 outline-good" : at === 3 && !topThree.has(d.page) ? "bg-meaning/40" : "bg-meaning")} style={{ left: `${100 * d.x}%`, bottom: `${0.2 + d.n * 0.92}em`, ...wait(i * 25) }} />;
          })}
          <p className="t-small absolute top-0 left-0 max-w-[45%] text-muted-foreground">The other pages are further away.</p>
          <p className="t-small absolute top-0 right-0 max-w-[45%] text-right font-semibold text-meaning">24 error lists, all in one group</p>
        </div>
        <div className="mt-[0.3em] flex justify-between"><Note>0</Note><Note>closer to the question →</Note><Note>{TOP}</Note></div>
      </div>
      {at === 3 ? (
        <div data-now><ResultList right={RIGHT} ms={200} rows={[...vector.slice(0, 3), vector[place - 1]!].map((h, i) => ({ page: h.page, name: short(h.page), place: i < 3 ? i + 1 : place, end: i < 3 ? <span className="t-small font-normal text-muted-foreground">goes to the model</span> : <span className="t-small text-bad">left out</span> }))} /></div>
      ) : <Note>Real scores. Each dot is one help page.</Note>}
    </div>
  );
}

const points = (word: string) => { const n = kw.piecesWith(word); return Math.log(1 + (kw.size - n + 0.5) / (n + 0.5)); };
const WORDS = ["E-781", "order"].map((w) => ({ w, n: kw.piecesWith(w), p: points(w) }));
const lit = data.sets.section.chunks.map((c) => c.text.includes("E-781"));
export function Code({ at }: { at: number }) {
  if (at === 1) return (
    <div>
      <div className="mb-[1.4em] text-[1.1em]"><Ask>What does E-781 mean for my order?</Ask></div>
      <Title>Points for each word</Title>
      <Bars label="4.6em" room="10em" thick="2.2em" gap="1.2em" ms={200} step={350} rows={WORDS.map((w, i) => ({
        label: `“${w.w}”`, value: w.p / WORDS[0]!.p, tone: "keyword" as const, strong: true,
        text: <span className="font-normal"><b className="font-semibold">{i === 0 ? "rare" : "common"}</b><span className="t-small text-muted-foreground"> in {w.n} of {kw.size} pieces</span></span>,
      }))} />
      <Note className="mt-[1.6em]" ms={950}>“what”, “does”, “for” and “my” are very common words, so this search skips them. We made the question longer, to compare two words.</Note>
    </div>
  );
  return (
    <div className="flex flex-col gap-[1.1em]">
      <Ask>{data.questions[CODE]!.question}</Ask>
      <ul aria-label={`${kw.size} pieces. One of them contains E-781.`} className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-[0.35em]">
        {range(kw.size).map((i) => <li key={i} className={cn("h-[1.7em] rounded-[0.25rem] border", lit[i] ? "sc-stamp border-keyword bg-keyword outline-2 outline-offset-2 outline-keyword" : "border-track bg-card")} style={lit[i] ? wait(500) : undefined} />)}
      </ul>
      <Note>All {kw.size} pieces of Deskly’s pages. “E-781” is in {kw.piecesWith("E-781")} of them.</Note>
      {at === 2 ? (
        <div data-now className="grid gap-[1.2em] @lg:grid-cols-2">
          {([["Vector search", place, "border-meaning", "text-meaning"], ["Keyword search", placeOf("keyword", CODE), "border-keyword", "text-keyword"]] as const).map(([name, at, edge, ink], i) => (
            <p key={name} className={cn("sc-in border-t-2 pt-[0.5em]", edge)} style={wait(i * 250)}><b className={cn("font-semibold", ink)}>{name}</b><br />{at === 1 ? <Say tone="ok"><span className="font-medium text-foreground">The right list is at place {at}</span></Say> : <span className="font-medium">The right list is at place {at}</span>}</p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const lists: Record<"vector" | "keyword", { page: string; place: number; score: number }[]> = {
  vector: [...vector.slice(0, 3), vector[place - 1]!].map((h, i) => ({ page: h.page, place: i < 3 ? i + 1 : place, score: h.score })),
  keyword: keyword.slice(0, 1).map((h) => ({ page: h.page, place: 1, score: h.score })),
};
export function Join({ at }: { at: number }) {
  const list = (id: "vector" | "keyword") => (
    <section>
      <ResultList of={id === "vector" ? "meaning" : "keyword"} right={RIGHT} rows={lists[id].map((r, i) => ({
        page: r.page, name: short(r.page), place: r.place,
        end: <span key={at >= 2 ? "p" : "s"} className="sc-fade" style={wait(at === 2 ? 200 + i * 200 : 0)}>{at >= 2 ? <span data-flip={`${id}-${r.page}`} className="inline-block">1/{60 + r.place}</span> : r.score.toFixed(2)}</span>,
      }))} />
      {id === "keyword" ? <Note className="mt-[0.6em]">No other piece has the code.</Note> : null}
    </section>
  );
  const top = lists.keyword[0]!.score, best = lists.vector[0]!.score;
  return (
    <div className="flex flex-col gap-[1.2em]">
      <div className="grid gap-[1.4em] @lg:grid-cols-2">{list("vector")}{list("keyword")}</div>
      {at === 1 ? (
        <div data-now>
          <Bars label="8.8em" room="3.4em" gap="0.7em" step={300} rows={[{ label: "Best vector score", value: best / top, text: best.toFixed(2), tone: "meaning" }, { label: "Best keyword score", value: 1, text: top.toFixed(2), tone: "keyword" }]} />
          <Note className="mt-[0.8em]" ms={700}>These two numbers do not use the same scale.</Note>
        </div>
      ) : null}
      {at === 2 ? <p data-now className="sc-in" style={wait(900)}><b className="font-semibold">Points = 1 ÷ (60 + place).</b> The 60 comes from the first paper about RRF, and some tools use another number. It keeps one first place from deciding alone.</p> : null}
      {at === 3 ? (
        <div data-now><ResultList of="position" right={RIGHT} ms={200} rows={joined.slice(0, 3).map((h, i) => {
          const v = vector.findIndex((x) => x.page === h.page) + 1, k = keyword.findIndex((x) => x.page === h.page) + 1;
          return { page: h.page, name: short(h.page), place: i + 1, end: <>{[v && `1/${60 + v}`, k && `1/${60 + k}`].filter(Boolean).join(" + ")} = {h.score.toFixed(3)}</> };
        })} /></div>
      ) : null}
    </div>
  );
}

const Score = ({ name, kind }: { name: string; kind: "plain" | "code" }) => {
  const c = change("meaning", "position", kind);
  return (
    <section className="sc-in">
      <div className="mb-[0.7em] flex flex-wrap items-baseline justify-between gap-x-[1.2em]"><Title className="!mb-0">{name}</Title><p className="sc-in flex gap-x-[1.2em]" style={wait(700)}><Say tone="ok">{c.better} got better</Say><Say tone="bad">{c.worse} got worse</Say></p></div>
      <Bars label="6.8em" room="4.6em" gap="0.7em" step={300} ms={100} rows={[
        { label: "Vector search", value: c.before / c.n, text: `${c.before} of ${c.n}`, tone: "meaning" },
        { label: "Both, joined", value: c.after / c.n, strong: true, text: `${c.after} of ${c.n}` },
      ]} />
    </section>
  );
};
const LOST = change("meaning", "position", "plain").worse, WON = change("meaning", "position", "code").better;
function Rerankers() {
  const kinds = [["Plain questions", "plain"], ["Code questions", "code"]] as const, ids = ["minilm", "mxbai"] as const;
  const cell = "px-[0.35em] py-[0.8em] align-top whitespace-nowrap";
  return (
    <div>
      <table className="w-full border-collapse text-left">
        <caption className="t-title text-left">Right page in the first three</caption>
        <thead><tr className="border-b-[1.5px] border-muted-foreground"><td />{["Joined list", "First reranker", "Second reranker"].map((h) => <th key={h} scope="col" className="px-[0.35em] pb-[0.4em] align-bottom font-semibold">{h}</th>)}</tr></thead>
        <tbody>
          {kinds.map(([name, kind]) => (
            <tr key={kind} className="border-b">
              <th scope="row" className="py-[0.8em] pr-[0.5em] font-medium">{name}</th>
              <td className={cell}><b className="text-[1.3em] font-semibold">{recall("position", kind).hits}</b> <span className="text-muted-foreground">of {recall("position", kind).n}</span></td>
              {ids.map((id, i) => {
                const c = change("position", id, kind), by = c.after - c.before;
                return <td key={id} className={cell}><span className="sc-in block" style={wait(300 + i * 500)}><b className="text-[1.3em] font-semibold">{c.after}</b> <span className="text-muted-foreground">of {c.n}</span><br />{by ? <Say tone={by > 0 ? "ok" : "bad"}>{Math.abs(by)} {by > 0 ? "more" : "fewer"}</Say> : <span className="text-muted-foreground">the same</span>}</span></td>;
              })}
            </tr>
          ))}
          <tr><th scope="row" className="py-[0.8em] pr-[0.5em] font-medium">Extra time</th><td className={cell}>none</td>{ids.map((id) => <td key={id} className={cell}>{(reranker(id).ms / 1000).toFixed(1)} s</td>)}</tr>
        </tbody>
      </table>
      <Note className="mt-[0.9em]">Two small free models on a laptop, 20 pages for each question. A larger model or other pages can give another result. {recall("position", "plain").n} plain questions are few, so a change of 2 can be luck.</Note>
    </div>
  );
}
export function Price({ at }: { at: number }) {
  if (at < 2) return (
    <div className="flex flex-col gap-[1.5em]">
      <Score name="Questions with an error code" kind="code" />
      {at === 1 ? <div data-now><Score name="Plain questions" kind="plain" /></div> : null}
      {at === 1 ? <Note ms={1000}>Think of coins. {LOST} coins all show the same side in 1 of {coins(LOST)} tries, so {LOST} changes in one direction can be luck. With {WON} coins, it is 1 of {coins(WON)}.</Note> : <Note>How often the right page was in the first three. Measured on our {data.questions.length} test questions.</Note>}
    </div>
  );
  if (at === 4) return <Rerankers />;
  if (at === 2) {
    const right = data.questions[PARTS]!.page;
    return (
      <div className="flex flex-col gap-[1.2em]">
        <div className="text-[1.1em]"><Ask>{data.questions[PARTS]!.question}</Ask></div>
        <div className="grid gap-[1.2em] @lg:grid-cols-3">
          {(["meaning", "keyword", "position"] as Column[]).map((method, n) => {
            const hits = rank(method, PARTS).slice(0, 3), at = placeOf(method, PARTS);
            return (
              <section key={method} {...now(n > 0)} className="sc-in" style={wait(n * 350)}>
                <ResultList of={method} right={right} rows={hits.map((h, i) => ({ page: h.page, name: titleOf[h.page]!, place: i + 1 }))} />
                {hits.some((h) => h.page === right) ? null : <p className="mt-[0.6em]"><Say tone="bad" className="t-small">Right page: {at ? `place ${at}` : "not found"}</Say></p>}
              </section>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="grid items-center gap-[1.1em] @lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <div><p className="mb-[0.6em] font-semibold">Best 20 pages</p><ul className="grid grid-cols-10 gap-[0.35em] @lg:grid-cols-5">{range(20).map((i) => <li key={i} className={cn("sc-in h-[2.1em] rounded-[0.25rem] border", [4, 9, 13].includes(i) ? "border-foreground bg-foreground" : "border-track bg-card")} style={wait(i * 25)} />)}</ul></div>
        <span aria-hidden="true" className="text-center text-muted-foreground">→</span>
        <div className="sc-in" style={wait(500)}><Frame name="Reranker"><Note>It reads the question together with one page, 20 times.</Note></Frame></div>
        <span aria-hidden="true" className="text-center text-muted-foreground">→</span>
        <div><p className="mb-[0.6em] font-semibold">Best 3, in a new order</p><div className="grid grid-cols-3 gap-[0.4em] @lg:grid-cols-1">{["First", "Second", "Third"].map((t, i) => <div key={t} className="sc-in" style={wait(950 + i * 180)}><Mini title={t} on /></div>)}</div></div>
      </div>
      <Note className="mt-[1.4em]">A drawing. Real systems often give it 50 to 150 results.</Note>
    </div>
  );
}
