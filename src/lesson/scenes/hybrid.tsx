import { data, keywords, placeOf, rank, recall, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { bodyOf, Ask, Frame, Mark, Mini, Note, Paper, range, wait } from "./shapes";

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
      {lines(id, code).shown.map((l) => <p key={l} className="text-[15px]">{code && l.startsWith(code) ? <Mark>{l}</Mark> : l}</p>)}
      <p className="text-[15px] text-muted-foreground">… and {lines(id, code).left} more</p>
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
    <div className="flex flex-col gap-4">
      <Ask>{data.questions[CODE]!.question}</Ask>
      <div className="grid gap-3 sm:grid-cols-2"><ListCard id={RIGHT} code="E-781" ms={150} />{at === 1 ? <ListCard id={OTHER} ms={0} /> : null}</div>
      {at === 1 ? <Note ms={400}>Two of the 24 lists. All of them look like this.</Note> : null}
    </div>
  );
  return (
    <div className="flex flex-col gap-3">
      <Ask small>{data.questions[CODE]!.question}</Ask>
      <div className="relative mt-1 h-[116px] border-b-[1.5px] border-foreground">
        {strip.map((d, i) => {
          const right = d.page === RIGHT;
          return <i key={d.page} className={cn("sc-drop absolute size-[11px] -translate-x-1/2 rounded-full", !d.code ? "bg-foreground/25" : at === 3 && right ? "bg-good outline-2 outline-offset-2 outline-good" : at === 3 && !topThree.has(d.page) ? "bg-meaning/40" : "bg-meaning")} style={{ left: `${100 * d.x}%`, bottom: 3 + d.n * 14, ...wait(i * 25) }} />;
        })}
        <p className="absolute top-0 left-0 max-w-[45%] text-[14px] text-muted-foreground">The other pages are further away.</p>
        <p className="absolute top-0 right-0 max-w-[45%] text-right text-[14px] font-semibold text-meaning">24 error lists, all in one group</p>
      </div>
      <p className="flex justify-between text-[14px] text-muted-foreground"><span>0</span><span>closeness to the question →</span><span>{TOP}</span></p>
      {at === 3 ? (
        <ol className="flex flex-col text-[15px]">
          {[...vector.slice(0, 3), vector[place - 1]!].map((h, i) => (
            <li key={h.page} className={cn("sc-in flex gap-3 border-b px-2 py-1", h.page === RIGHT && "rounded-md bg-good-soft font-semibold")} style={wait(200 + i * 150)}>
              <span className="w-6 tabular-nums">{i < 3 ? i + 1 : place}</span><span className="flex-1">{short(h.page)}{h.page === RIGHT ? <span className="text-good"> ✓ the right one</span> : null}</span><span className="text-[14px] text-muted-foreground">{i < 3 ? "goes to the model" : "✕ left out"}</span>
            </li>
          ))}
        </ol>
      ) : <Note>Real scores. Each dot is one help page.</Note>}
    </div>
  );
}

const points = (word: string) => { const n = kw.piecesWith(word); return Math.log(1 + (kw.size - n + 0.5) / (n + 0.5)); };
const WORDS = ["E-781", "order"].map((w) => ({ w, n: kw.piecesWith(w), p: points(w) }));
const lit = data.sets.section.chunks.map((c) => c.text.includes("E-781"));
export function Code({ at }: { at: number }) {
  if (at === 1) return (
    <div className="flex flex-col gap-5">
      <Ask>What does E-781 mean for my order?</Ask>
      <ul className="flex flex-col gap-4">
        {WORDS.map((w, i) => (
          <li key={w.w} className="sc-in" style={wait(200 + i * 350)}>
            <p className="mb-1 flex justify-between gap-3 text-[15px]"><b>“{w.w}”</b><span>in {w.n} of {kw.size} pieces</span></p>
            <span aria-hidden="true" className="block h-4"><span className="sc-bar block h-full rounded-full bg-keyword" style={{ width: `${(100 * w.p) / WORDS[0]!.p}%`, ...wait(400 + i * 350) }} /></span>
            <Note>{i === 0 ? "rare, so it gets many points" : "common, so it gets few points"}</Note>
          </li>
        ))}
        <li className="sc-in text-[15px] text-muted-foreground" style={wait(950)}>“what”, “does”, “for” and “my” are very common words, so this search skips them. We made the question longer, to compare two words.</li>
      </ul>
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <Ask small>{data.questions[CODE]!.question}</Ask>
      <ul aria-label={`${kw.size} pieces. One of them contains E-781.`} className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5">
        {range(kw.size).map((i) => <li key={i} className={cn("h-7 rounded-[4px] border", lit[i] ? "sc-stamp border-keyword bg-keyword-soft outline-2 outline-keyword" : "bg-card")} style={lit[i] ? wait(500) : undefined} />)}
      </ul>
      <Note>All {kw.size} pieces of Deskly’s pages. “E-781” is in {kw.piecesWith("E-781")} of them.</Note>
      {at === 2 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <p className="sc-in border-t-2 border-meaning pt-1.5 text-[15px]"><b className="text-meaning">Vector search</b><br />The right list is at place {place}.</p>
          <p className="sc-in border-t-2 border-keyword pt-1.5 text-[15px]" style={wait(250)}><b className="text-keyword-ink">Keyword search</b><br />The right list is at place {placeOf("keyword", CODE)}. <span className="font-semibold text-good">✓</span></p>
        </div>
      ) : null}
    </div>
  );
}

interface Row { page: string; place: number; score: string }
const rows = { vector: [...vector.slice(0, 3), vector[place - 1]!].map((h, i): Row => ({ page: h.page, place: i < 3 ? i + 1 : place, score: h.score.toFixed(2) })), keyword: keyword.slice(0, 1).map((h, i): Row => ({ page: h.page, place: i + 1, score: h.score.toFixed(2) })) };
export function Join({ at }: { at: number }) {
  const list = (id: "vector" | "keyword") => (
    <section>
      <h3 className={cn("border-b-2 pb-1 text-[15px] font-semibold", id === "vector" ? "border-meaning text-meaning" : "border-keyword text-keyword-ink")}>{id === "vector" ? "Vector search" : "Keyword search"}</h3>
      <ol>
        {rows[id].map((r, i) => (
          <li key={r.page} className={cn("sc-in flex items-baseline gap-2 border-b px-1.5 py-1.5 text-[14.5px]", r.page === RIGHT && "rounded-md bg-good-soft font-semibold")} style={wait(i * 110)}>
            <span className="w-5 text-muted-foreground tabular-nums">{r.place}</span>
            <span className="flex-1">{r.page === RIGHT ? <span className="text-good">✓ </span> : null}{short(r.page)}</span>
            <span key={at >= 2 ? "p" : "s"} className="sc-fade tabular-nums" style={wait(at === 2 ? 200 + i * 200 : 0)}>{at >= 2 ? <span data-flip={`${id}-${r.page}`} className="inline-block">1/{60 + r.place}</span> : r.score}</span>
          </li>
        ))}
      </ol>
      {id === "keyword" ? <Note className="mt-1.5">No other piece has the code.</Note> : null}
    </section>
  );
  const top = Number(rows.keyword[0]!.score), best = Number(rows.vector[0]!.score);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">{list("vector")}{list("keyword")}</div>
      {at === 1 ? (
        <div className="flex flex-col gap-2 text-[15px]">
          {([["Best vector score", best, "bg-meaning"], ["Best keyword score", top, "bg-keyword"]] as const).map(([name, v, colour], i) => (
            <p key={name} className="sc-in grid grid-cols-[150px_1fr_44px] items-center gap-3" style={wait(i * 300)}><span>{name}</span><span aria-hidden="true" className="block h-4"><span className={cn("sc-bar block h-full rounded-full", colour)} style={{ width: `${(100 * v) / top}%`, ...wait(150 + i * 300) }} /></span><b className="tabular-nums">{v}</b></p>
          ))}
          <Note ms={700}>These two numbers do not use the same scale.</Note>
        </div>
      ) : null}
      {at === 2 ? <p className="sc-in text-[15px]" style={wait(900)}>Points = 1 ÷ (60 + place). The 60 comes from the first paper about RRF, and some tools use another number. It keeps one first place from deciding alone.</p> : null}
      {at === 3 ? (
        <section className="sc-in">
          <h3 className="border-b-2 border-foreground pb-1 text-[15px] font-semibold">Joined by place</h3>
          <ol>
            {joined.slice(0, 3).map((h, i) => {
              const v = vector.findIndex((x) => x.page === h.page) + 1, k = keyword.findIndex((x) => x.page === h.page) + 1;
              return (
                <li key={h.page} className={cn("sc-in flex items-baseline gap-2 border-b px-1.5 py-1.5 text-[14.5px]", h.page === RIGHT && "rounded-md bg-good-soft font-semibold")} style={wait(200 + i * 250)}>
                  <span className="w-5 text-muted-foreground">{i + 1}</span><span className="flex-1">{h.page === RIGHT ? <span className="text-good">✓ </span> : null}{short(h.page)}</span>
                  <span className="tabular-nums">{[v && `1/${60 + v}`, k && `1/${60 + k}`].filter(Boolean).join(" + ")} = {h.score.toFixed(3)}</span>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}
    </div>
  );
}

const Score = ({ name, kind, ms }: { name: string; kind: "plain" | "code"; ms: number }) => {
  const a = recall("meaning", kind), b = recall("position", kind), up = b.hits > a.hits;
  return (
    <div className="sc-in" style={wait(ms)}>
      <p className="mb-1.5 text-[15px] font-semibold">{name}</p>
      {([["Vector search alone", a], ["Both, joined by place", b]] as const).map(([label, r], i) => (
        <p key={label} className="mb-1.5 grid grid-cols-[150px_1fr_74px] items-center gap-3 text-[15px]">
          <span>{label}</span>
          <span aria-hidden="true" className="block h-4 rounded-full bg-muted"><span className={cn("sc-bar block h-full rounded-full", i ? "bg-foreground" : "bg-meaning")} style={{ width: `${(100 * r.hits) / r.n}%`, ...wait(ms + 150 + i * 300) }} /></span>
          <span className="font-serif text-[18px] whitespace-nowrap tabular-nums">{r.hits} of {r.n}</span>
        </p>
      ))}
      <p className={cn("sc-fade text-[14px] font-semibold", up ? "text-good" : "text-bad")} style={wait(ms + 700)}>{up ? "✓ better" : "✕ worse"}</p>
    </div>
  );
};
export function Price({ at }: { at: number }) {
  if (at < 2) return (
    <div className="flex flex-col gap-4">
      <Score name="Questions with an error code" kind="code" ms={0} />
      {at === 1 ? <Score name="Plain questions" kind="plain" ms={0} /> : null}
      <Note>How often the right page was in the first three. Measured on our {data.questions.length} test questions.</Note>
    </div>
  );
  if (at === 2) {
    const right = data.questions[PARTS]!.page, after = rank("position", PARTS), k = rank("keyword", PARTS);
    return (
      <div className="flex flex-col gap-4">
        <Ask small>{data.questions[PARTS]!.question}</Ask>
        <div className="grid gap-4 sm:grid-cols-3">
          {([["Vector search", rank("meaning", PARTS).slice(0, 3), "border-meaning text-meaning"], ["Keyword search", k.slice(0, 3), "border-keyword text-keyword-ink"], ["Joined by place", after.slice(0, 3), "border-foreground"]] as const).map(([name, hits, head], n) => (
            <section key={name} className="sc-in" style={wait(n * 350)}>
              <h3 className={cn("border-b-2 pb-1 text-[15px] font-semibold", head)}>{name}</h3>
              <ol>{hits.map((h, i) => <li key={h.page} className={cn("border-b px-1 py-1.5 text-[14.5px]", h.page === right && "rounded-md bg-good-soft font-semibold")}>{i + 1}. {titleOf[h.page]}{h.page === right ? <span className="text-good"> ✓</span> : null}</li>)}</ol>
              {hits.some((h) => h.page === right) ? null : <p className="mt-1 text-[14px] text-bad">✕ Right page: {placeOf(n === 1 ? "keyword" : "position", PARTS) ? `place ${placeOf("position", PARTS)}` : "not found"}</p>}
            </section>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
      <div><p className="mb-2 text-[15px] font-medium">Best 20 pages</p><ul className="grid grid-cols-5 gap-1.5">{range(20).map((i) => <li key={i} className={cn("sc-in h-8 rounded-[4px] border bg-card", [4, 9, 13].includes(i) && "border-[1.5px] border-foreground bg-accent")} style={wait(i * 25)} />)}</ul></div>
      <span aria-hidden="true" className="text-center">→</span>
      <div className="sc-in" style={wait(500)}><Frame name="Reranker"><Note>It reads the question together with one page, 20 times.</Note></Frame></div>
      <span aria-hidden="true" className="text-center">→</span>
      <div><p className="mb-2 text-[15px] font-medium">Best 3, in a new order</p><div className="flex flex-col gap-1.5">{["First", "Second", "Third"].map((t, i) => <div key={t} className="sc-in" style={wait(950 + i * 180)}><Mini title={t} on /></div>)}</div></div>
      <Note className="sm:col-span-5">A drawing. We did not measure a reranker here. Real systems often give it 50 to 150 results.</Note>
    </div>
  );
}
