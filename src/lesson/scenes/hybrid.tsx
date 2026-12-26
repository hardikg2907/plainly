import { STACKED, useMedia } from "@/lib/media";
import { ArrowRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ResultList } from "../panels/result-list";
import { titleOf } from "../titles.data";
import { BOTH, CARDS, CHANGE, CODE_ASKED, FUSED, INDEX, KEYWORDS, LOOKALIKE, MOVED, PARTS_ASKED, RERANK_MS, SCORES, TOP as BEST, TOTALS } from "./hybrid.data";
import { Ask, Bars, Frame, Mark, Note, Paper, range, Say, Ticks, Title, wait } from "./shapes";

const { question, right: RIGHT, place, keywordPlace } = CODE_ASKED;
const { vector, keyword, joined } = BEST;
const short = (id: string) => titleOf[id]!.replace("Error codes, ", "Codes: ");

const ListCard = ({ card: { id, shown, left }, code, ms }: { card: { id: string; shown: string[]; left: number }; code?: string; ms: number }) => (
  <div className="sc-in" style={wait(ms)}>
    <Paper tag="Help page" title={titleOf[id]}>
      <div className="mt-[0.4em] flex flex-col gap-[0.45em] text-[max(var(--smallest),0.94em)]">
        {shown.map((l) => <p key={l}>{code && l.startsWith(code) ? <Mark>{l}</Mark> : l}</p>)}
        <p className="text-muted-foreground">… and {left} more</p>
      </div>
    </Paper>
  </div>
);

const Ranked = ({ score, to }: { score: number; to: string }) => (
  <span className="flex items-baseline gap-[0.8em]">{to ? <span className={cn("sc-fade t-small", to === "left out" ? "text-bad" : "font-normal text-muted-foreground")}>{to}</span> : null}<span className="tabular-nums">{score.toFixed(2)}</span></span>
);

// The best score of each error list for this question, on a line from 0 to 0.5.
const TOP = 0.5;
const strip = (() => {
  const columns = new Map<number, number>();
  return SCORES.map(([page, score]) => { const x = Math.round((score / TOP) * 60) / 60, n = columns.get(x) ?? 0; columns.set(x, n + 1); return { page, x, n, code: page.startsWith("errors") }; });
})();
const topThree = new Set(vector.map((h) => h.page));

export function Lists({ at }: { at: number }) {
  // A phone has room for one card, and the second one takes its place.
  const stacked = useMedia(STACKED);
  if (at < 3) return (
    <div className={cn("mx-auto flex flex-col gap-[1.1em]", at < 2 && "max-w-[30em]")}>
      <div className="text-[1.1em]" data-flip="ask"><Ask>{question}</Ask></div>
      <div className={cn("grid min-h-[13em] items-start gap-[0.9em]", at === 2 && "@lg:grid-cols-2")}>
        {at === 1 || (at === 2 && !stacked) ? <ListCard card={CARDS.right} code="E-781" ms={150} /> : null}
        {at === 2 ? <ListCard card={CARDS.other} ms={150} /> : null}
      </div>
    </div>
  );
  return (
    <div className="flex flex-col gap-[0.9em] max-[899px]:gap-[0.6em]">
      <div className="text-[1.1em] max-[899px]:text-[1em]"><Ask>{question}</Ask></div>
      <div>
        <div className={cn("relative h-[8.2em] border-b-[1.5px] border-muted-foreground max-[899px]:h-[7em]", at >= 4 && "max-[899px]:h-[5.6em]")}>
          {strip.map((d, i) => {
            const right = d.page === RIGHT;
            return <i key={d.page} className={cn("sc-drop absolute size-[0.72em] -translate-x-1/2 rounded-full", !d.code ? "bg-foreground/30" : at >= 4 && right ? "bg-good outline-2 outline-offset-2 outline-good" : at >= 4 && !topThree.has(d.page) ? "bg-meaning/40" : "bg-meaning")} style={{ left: `${100 * d.x}%`, bottom: `${0.2 + d.n * 0.92}em`, ...wait(i * 25) }} />;
          })}
          <p className="t-small absolute top-0 left-0 max-w-[45%] text-muted-foreground">other pages</p>
          <p className="t-small absolute top-0 right-0 max-w-[45%] text-right font-semibold text-meaning">24 error lists</p>
        </div>
        <div className={cn("mt-[0.3em] flex justify-between gap-[1em]", at >= 4 && "max-[899px]:hidden")}><Note>0</Note><Note>cosine similarity to the question →</Note><Note>{TOP}</Note></div>
      </div>
      <div className="min-h-[11em] max-[899px]:min-h-0">
        {at >= 4 ? (
          <div data-now><ResultList head="Cosine similarity" right={RIGHT} ms={at === 4 ? 200 : -1200} rows={[
            ...vector.map((h, i) => ({ page: h.page, name: short(h.page), place: i + 1, end: <Ranked score={h.score} to={at === 5 ? "to the model" : ""} /> })),
            { page: "more", name: <span className="text-muted-foreground">{place - 4} more error lists</span>, place: "…" },
            { page: RIGHT, name: short(RIGHT), place, end: <Ranked score={BEST.atPlace.score} to={at === 5 ? "left out" : ""} /> },
          ]} /></div>
        ) : null}
      </div>
    </div>
  );
}

const Field = ({ lit, ms, small }: { lit: boolean[]; ms: number; small?: boolean }) => (
  <ul aria-hidden="true" className={cn("grid grid-cols-[repeat(15,minmax(0,1fr))]", small ? "gap-[0.25em]" : "gap-[0.35em]")}>
    {lit.map((on, i) => <li key={i} className={cn("rounded-[0.25rem] border", small ? "h-[1.15em] max-[899px]:h-[0.9em]" : "h-[1.7em]", on ? "sc-stamp border-keyword bg-keyword" : "border-control-border bg-card")} style={on ? wait(ms) : undefined} />)}
  </ul>
);
const LookAlike = ({ at }: { at: number }) => (
  <div className="mx-auto max-w-[36em]">
    <div className="mb-[1.4em] text-[1.1em] max-[899px]:mb-[0.8em]"><Ask>{LOOKALIKE.question}</Ask></div>
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="t-small border-b-[1.5px] border-muted-foreground text-muted-foreground">
          <th scope="col" className="pb-[0.4em] font-medium">Help page</th>
          <th scope="col" className="px-[0.6em] pb-[0.4em] font-medium text-meaning">Vector score</th>
          <th scope="col" className="w-[9em] pb-[0.4em] font-medium text-keyword">{at === 5 ? "Has “SKU-4471”" : ""}</th>
        </tr>
      </thead>
      <tbody>
        {LOOKALIKE.pages.map((p, i) => (
          <tr key={p.page} className={cn("border-b", p.page === LOOKALIKE.right && "bg-good-soft font-semibold")}>
            <th scope="row" className={cn("py-[0.8em] pr-[0.4em]", p.page !== LOOKALIKE.right && "font-medium")}>{p.title}{p.page === LOOKALIKE.right ? <span className="sr-only"> (the right page)</span> : null}</th>
            <td className="px-[0.6em] tabular-nums">{p.score}</td>
            <td>{at === 5 ? <span className="sc-in inline-block" style={wait(i * 200)}><Say tone={p.has ? "ok" : "bad"}>{p.has ? "yes" : "no"}</Say></span> : null}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
export function Code({ at }: { at: number }) {
  if (at >= 4) return <LookAlike at={at} />;
  if (at === 1 || at === 2) return (
    <div className="mx-auto max-w-[36em]">
      <div className="mb-[1.6em] text-[1.1em] max-[899px]:mb-[0.9em]"><Ask>What does E-781 mean for my order?</Ask></div>
      <div className="min-h-[17em] max-[899px]:min-h-[12em]">
        {at === 1 ? (
          <div className="flex flex-col gap-[1.3em] max-[899px]:gap-[0.8em]">
            {KEYWORDS.words.map((w, i) => (
              <section key={w.w} className="sc-in" style={wait(i * 500)}>
                <p className="mb-[0.5em] font-medium"><b className="font-semibold text-keyword">“{w.w}”</b> in {w.n} of {KEYWORDS.size} chunks</p>
                <Field small lit={i ? KEYWORDS.order : KEYWORDS.lit} ms={300 + i * 500} />
              </section>
            ))}
          </div>
        ) : (
          <>
            <Title>Points for each word</Title>
            <Bars label="4.6em" room="5em" thick="2.2em" gap="1.2em" ms={0} step={350} rows={KEYWORDS.words.map((w, i) => ({ label: `“${w.w}”`, value: w.p / KEYWORDS.words[0]!.p, tone: "keyword" as const, strong: true, text: i === 0 ? "rare" : "common" }))} />
          </>
        )}
      </div>
    </div>
  );
  return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1.3em]">
      <div className="text-[1.1em]"><Ask>{question}</Ask></div>
      {at === 0 ? (
        <table className="w-full border-collapse text-left">
          <thead><tr className="t-small border-b-[1.5px] border-muted-foreground text-muted-foreground"><th scope="col" className="pb-[0.4em] font-medium">Word</th><th scope="col" className="pb-[0.4em] font-medium">Chunks that have it, by number</th></tr></thead>
          <tbody>
            {INDEX.map((row, i) => (
              <tr key={row.w} className={cn("sc-in border-b", i === 0 && "bg-keyword-soft font-semibold")} style={wait(i * 300)}>
                <th scope="row" className="py-[0.7em] pr-[1em] pl-[0.4em] font-mono font-semibold">{row.w}</th>
                <td className="tabular-nums">{row.chunks.length > 6 ? `${row.chunks.slice(0, 5).join(", ")}, … (${row.chunks.length} in all)` : row.chunks.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="grid grid-cols-2 gap-[1.4em]">
          {([["Vector search", place, "border-meaning", "text-meaning"], ["Keyword search", keywordPlace, "border-keyword", "text-keyword"]] as const).map(([name, at, edge, ink], i) => (
            <div key={name} className={cn("sc-in border-t-2 pt-[0.6em]", edge)} style={wait(i * 350)}>
              <p className={cn("font-semibold", ink)}>{name}</p>
              <p className="mt-[0.3em] text-[1.6em] leading-tight font-semibold">Rank {at}</p>
              <p className="mt-[0.3em]">{at <= 3 ? <Say tone="ok">goes to the model</Say> : <Say tone="bad">left out</Say>}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const lists: Record<"vector" | "keyword", { page: string; place: number; score: number }[]> = {
  vector: [...vector, BEST.atPlace].map((h, i) => ({ page: h.page, place: i < 3 ? i + 1 : place, score: h.score })),
  keyword: keyword.map((h) => ({ page: h.page, place: 1, score: h.score })),
};
const points = (at: number) => (1 / (60 + at)).toFixed(4);
/** How long each bar can be: the first one ends, and the second one does not. `one` is a score of 1 on the scale of the bars above. */
const Limits = ({ one }: { one: number }) => (
  <>
    <Title>Highest possible score</Title>
    <ul className="flex flex-col gap-[0.9em] font-semibold">
      {([["Vector search", one, "1", "bg-meaning"], ["Keyword search", 1, "no limit", "bg-keyword"]] as const).map(([name, width, text, tone], i) => (
        <li key={name} className="sc-in grid grid-cols-[8.8em_1fr] items-center gap-[1em]" style={wait(i * 350)}>
          <span className="font-medium">{name}</span>
          <span className="flex items-center gap-[0.7em]">
            <span aria-hidden="true" className="flex items-center" style={{ width: `calc((100% - 3.4em) * ${width})` }}><i className={cn("h-[3px] flex-1", tone)} />{i ? <ArrowRightIcon className="-ml-[0.6em] size-[1.2em] text-keyword" /> : <i className={cn("h-[1em] w-[3px]", tone)} />}</span>
            <span className="whitespace-nowrap">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  </>
);

export function Join({ at }: { at: number }) {
  const stacked = useMedia(STACKED);
  if (at === 0) return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1.6em]">
      {BOTH.map((b, i) => (
        <section key={b.question} className="sc-in" style={wait(i * 450)}>
          <Ask>{b.question}</Ask>
          <dl className="mt-[0.7em] grid grid-cols-2 gap-[1em]">
            {([["Vector search", b.meaning, "text-meaning"], ["Keyword search", b.keyword, "text-keyword"]] as const).map(([name, p, ink]) => (
              <div key={name}><dt className={cn("font-semibold", ink)}>{name}</dt><dd><Say tone={p > 0 && p <= 3 ? "ok" : "bad"}>{p ? `rank ${p}` : "not found"}</Say></dd></div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
  const top = lists.keyword[0]!.score, best = lists.vector[0]!.score;
  if (at < 3) return (
    <div>
      <Title>Best score for E-781</Title>
      <Bars label="8.8em" room="3.4em" thick="2.2em" gap="1.4em" step={350} rows={[{ label: "Vector search", value: best / top, text: best.toFixed(2), tone: "meaning" }, { label: "Keyword search", value: 1, text: top.toFixed(2), tone: "keyword" }]} />
      {/* The place for this row is there before it comes, so the bars do not jump. */}
      <div className="mt-[1.8em] min-h-[6.5em]">{at === 2 ? <Limits one={1 / top} /> : null}</div>
    </div>
  );
  const list = (id: "vector" | "keyword") => (
    <section>
      <ResultList of={id === "vector" ? "meaning" : "keyword"} head="New score" right={RIGHT} ms={at === 3 ? 0 : -1200} rows={lists[id].map((r) => ({
        page: r.page, name: short(r.page), place: r.place, end: <span data-flip={at === 3 ? `${id}-${r.page}` : undefined} className="inline-block">{points(r.place)}</span>,
      }))} />
    </section>
  );
  return (
    <div className="flex flex-col gap-[1.6em]">
      {at === 4 && stacked ? null : <div className={cn("sc-soft grid gap-[1.4em] @lg:grid-cols-2 max-[899px]:gap-[0.8em]", at === 4 && "opacity-50")}>{list("vector")}{list("keyword")}</div>}
      <div className="min-h-[13em] max-[899px]:min-h-0">
        {at === 4 ? (
          <div data-now><ResultList of="position" title="Fused list, by RRF" head="New score" right={RIGHT} rows={joined.map((h, i) => {
            const from = ([["vector", BEST.vectorAll], ["keyword", BEST.keywordAll]] as const).flatMap(([id, all]) => { const p = all.indexOf(h.page) + 1; return p ? [{ id, p }] : []; });
            return { page: h.page, name: short(h.page), place: i + 1, end: from.map(({ id, p }, k) => <span key={id}>{k ? " + " : ""}<span data-flip={`${id}-${h.page}`} data-wait={i * 250} className="inline-block">{points(p)}</span></span>) };
          })} /></div>
        ) : null}
      </div>
    </div>
  );
}

const Score = ({ name, kind }: { name: string; kind: "plain" | "code" }) => {
  const c = CHANGE[kind];
  return (
    <div>
      <Title>{name}: right page in the top 3</Title>
      <Bars label="7.4em" room="4.8em" thick="2.4em" gap="1.4em" step={450} rows={[
        { label: "Vector search", value: c.before / c.n, text: `${c.before} of ${c.n}`, tone: "meaning" },
        { label: "Hybrid search", value: c.after / c.n, strong: true, text: `${c.after} of ${c.n}` },
      ]} />
    </div>
  );
};
/** Where the right page was, and where a reranker put it. */
const Moves = ({ rows, children }: { rows: { question: string; from: number; to: number }[]; children: string }) => (
  <div className="mx-auto max-w-[36em]">
    <Title>Rank of the right page</Title>
    <ul>
      {rows.map((r, i) => (
        <li key={r.question} className="sc-in flex flex-wrap items-center justify-between gap-x-[1.2em] gap-y-[0.3em] border-b py-[0.7em] last:border-b-0 max-[899px]:py-[0.45em]" style={wait(i * 300)}>
          <span className="font-medium">{r.question}</span>
          <span className="flex items-center gap-[0.6em] text-[1.25em] font-semibold tabular-nums"><span className="text-muted-foreground">{r.from}</span><ArrowRightIcon role="img" aria-label="now" className="size-[0.9em] text-muted-foreground" /><Say tone={r.to <= 3 ? "ok" : "bad"}>{r.to}</Say></span>
        </li>
      ))}
    </ul>
    <Note className="mt-[1em]">{children}</Note>
  </div>
);
export function Price({ at }: { at: number }) {
  const stacked = useMedia(STACKED);
  if (at < 2) return <Score key={at} name={at ? "Plain questions" : "Codes"} kind={at ? "plain" : "code"} />;
  if (at < 4) {
    const { right } = PARTS_ASKED, last = PARTS_ASKED.lists[2]!, wins = last.pages[0]!;
    return (
      <div className="flex flex-col gap-[1.2em] max-[899px]:gap-[0.8em]">
        <div className="text-[1.1em]"><Ask>{PARTS_ASKED.question}</Ask></div>
        {at === 3 && stacked ? null : (
          <div className={cn("sc-soft grid gap-[1.4em] @lg:grid-cols-2 max-[899px]:gap-[0.7em]", at === 3 && "opacity-60")}>
            {PARTS_ASKED.lists.slice(0, 2).map(({ method, pages }, n) => (
              <section key={method}><ResultList of={method} right={right} ms={at === 2 ? n * 450 : -1200} rows={pages.map((page, i) => ({ page, name: page === wins ? <b className="font-semibold">{titleOf[page]}</b> : titleOf[page]!, place: i + 1 }))} /></section>
            ))}
          </div>
        )}
        <div className="min-h-[17em] max-[899px]:min-h-0">
          {at === 3 ? <div data-now><ResultList of="position" title="Fused list, by RRF" head="Score of each list" right={right} rows={FUSED.map(({ page, scores }, i) => ({ page, name: page === wins ? <b className="font-semibold">{titleOf[page]}</b> : titleOf[page]!, place: i + 1, end: <span className="tabular-nums">{scores.join(" + ")}</span> }))} /></div> : null}
        </div>
      </div>
    );
  }
  if (at === 4) return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1.8em]">
      {([["Codes", CHANGE.code], ["Plain questions", CHANGE.plain]] as const).map(([name, c], i) => (
        <section key={name}>
          <p className="mb-[0.5em] flex flex-wrap items-baseline justify-between gap-x-[1em]"><b className="font-semibold">{name} that changed</b><span className="flex gap-[1em]"><Say tone="ok">{c.better} better</Say><Say tone="bad">{c.worse} worse</Say></span></p>
          <Ticks columns={10} ms={i * 500} step={70} list={range(c.better + c.worse).map((k) => k < c.better)} />
        </section>
      ))}
    </div>
  );
  return null;
}

const box = "h-[2.1em] max-[899px]:h-[1.5em] rounded-[0.25rem] border";
const Then = () => <span aria-hidden="true" className="text-center text-muted-foreground @max-lg:rotate-90">→</span>;
const Arrow = () => <span aria-hidden="true" className="text-center text-muted-foreground">→</span>;
/** One text on its way through a model. */
const Through = ({ text, model, out, ms }: { text: string[]; model: string; out: string; ms: number }) => (
  <div className="sc-in grid grid-cols-[1fr_auto_1.25fr_auto_1fr] items-center gap-[0.6em] max-[899px]:gap-[0.4em]" style={wait(ms)}>
    <div className="flex flex-col gap-[0.3em]">{text.map((t) => <p key={t} className="rounded-md border border-control-border bg-card px-[0.7em] py-[0.3em] font-medium">{t}</p>)}</div>
    <Arrow />
    <Frame name={model} className="bg-card">{null}</Frame>
    <Arrow />
    <p className="font-semibold">{out}</p>
  </div>
);

export function Rerank({ at }: { at: number }) {
  if (at === 1) return (
    <div className="flex flex-col gap-[1.6em] max-[899px]:gap-[0.8em]">
      <Through text={["The query"]} model="Embedding model" out="its own vector" ms={0} />
      <Through text={["One chunk"]} model="Embedding model" out="its own vector" ms={400} />
    </div>
  );
  if (at === 2) return <Through text={["The query", "One chunk"]} model="Reranker" out="one score for the pair" ms={0} />;
  if (at === 3) return (
    <div className="mx-auto max-w-[36em]">
      <Title>Time to sort 20 chunks, on a laptop</Title>
      <ul className="flex flex-col gap-[1.2em]">
        {RERANK_MS.map((ms, i) => (
          <li key={ms} className="sc-in" style={wait(i * 350)}>
            <p className="mb-[0.3em] flex flex-wrap justify-between gap-x-[1em] font-medium"><span>{i ? "The slower reranker" : "The faster reranker"}</span><b className="font-semibold">about {(ms / 1000).toFixed(1)} seconds</b></p>
            <i aria-hidden="true" className="block h-[1.6em] rounded-[0.25rem] bg-foreground" style={{ width: `${(100 * ms) / Math.max(...RERANK_MS)}%` }} />
          </li>
        ))}
      </ul>
    </div>
  );
  if (at === 4) return <Moves key="plain" rows={MOVED.plain}>Before and after the slower reranker, a small free cross-encoder.</Moves>;
  if (at === 5) return <Moves key="code" rows={MOVED.code}>{`3 of the ${CHANGE.code.n} code questions. The other reranker helped neither group.`}</Moves>;
  if (at === 6) return (
    <div className="mx-auto max-w-[36em]">
      <Title>Right page in the top 3, of {TOTALS.vector.n} questions</Title>
      <Bars label="7.4em" room="4.8em" thick="2.4em" gap="1.2em" step={350} rows={([["Vector search", TOTALS.vector.hits, "meaning"], ["Hybrid search", TOTALS.hybrid.hits, undefined], ["With reranker", TOTALS.reranked, undefined]] as const).map(([label, hits, tone]) => ({ label, value: hits / TOTALS.vector.n, text: `${hits} of ${TOTALS.vector.n}`, tone, strong: label === "With reranker" }))} />
    </div>
  );
  const squares = "grid grid-cols-10 gap-[0.35em] @lg:grid-cols-5";
  return (
    <div className="grid items-center gap-[1.1em] @lg:grid-cols-[1fr_auto_1fr_auto_1fr] max-[899px]:gap-[0.3em]">
      <div><p className="mb-[0.6em] font-semibold max-[899px]:mb-[0.3em]">Best 20 chunks, fused</p><ul aria-hidden="true" className={squares}>{range(20).map((i) => <li key={i} className={cn("sc-in border-control-border bg-card", box)} style={wait(i * 25)} />)}</ul></div>
      <Then />
      <div className="sc-in" style={wait(500)}><Frame name="Reranker" className="bg-card"><p>Reads them and sorts them again</p></Frame></div>
      <Then />
      <div><p className="mb-[0.6em] font-semibold max-[899px]:mb-[0.3em]">New top 3, to the model</p><ul aria-hidden="true" className={squares}>{range(3).map((i) => <li key={i} className={cn("sc-in border-foreground bg-foreground", box)} style={wait(950 + i * 180)} />)}</ul></div>
    </div>
  );
}
