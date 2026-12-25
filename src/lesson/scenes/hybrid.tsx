import { STACKED, useMedia } from "@/lib/media";
import { ArrowRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ResultList } from "../panels/result-list";
import { titleOf } from "../titles.data";
import { BOTH, CARDS, CHANGE, CODE_ASKED, KEYWORDS, MOVED, PARTS_ASKED, SCORES, TOP as BEST } from "./hybrid.data";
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
        <div className="relative h-[8.2em] border-b-[1.5px] border-muted-foreground max-[899px]:h-[7em]">
          {strip.map((d, i) => {
            const right = d.page === RIGHT;
            return <i key={d.page} className={cn("sc-drop absolute size-[0.72em] -translate-x-1/2 rounded-full", !d.code ? "bg-foreground/30" : at === 4 && right ? "bg-good outline-2 outline-offset-2 outline-good" : at === 4 && !topThree.has(d.page) ? "bg-meaning/40" : "bg-meaning")} style={{ left: `${100 * d.x}%`, bottom: `${0.2 + d.n * 0.92}em`, ...wait(i * 25) }} />;
          })}
          <p className="t-small absolute top-0 left-0 max-w-[45%] text-muted-foreground">other pages</p>
          <p className="t-small absolute top-0 right-0 max-w-[45%] text-right font-semibold text-meaning">24 error lists</p>
        </div>
        <div className={cn("mt-[0.3em] flex justify-end", at === 4 && "max-[899px]:hidden")}><Note>closer to the question →</Note></div>
      </div>
      <div className="min-h-[11em] max-[899px]:min-h-0">
        {at === 4 ? (
          <div data-now><ResultList right={RIGHT} ms={200} rows={[...vector, BEST.atPlace].map((h, i) => ({ page: h.page, name: short(h.page), place: i < 3 ? i + 1 : place, end: i < 3 ? <span className="t-small font-normal text-muted-foreground">to the model</span> : <span className="t-small text-bad">left out</span> }))} /></div>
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
export function Code({ at }: { at: number }) {
  if (at === 1 || at === 2) return (
    <div className="mx-auto max-w-[36em]">
      <div className="mb-[1.6em] text-[1.1em] max-[899px]:mb-[0.9em]"><Ask>What does E-781 mean for my order?</Ask></div>
      <div className="min-h-[17em] max-[899px]:min-h-[12em]">
        {at === 1 ? (
          <div className="flex flex-col gap-[1.3em] max-[899px]:gap-[0.8em]">
            {KEYWORDS.words.map((w, i) => (
              <section key={w.w} className="sc-in" style={wait(i * 500)}>
                <p className="mb-[0.5em] font-medium"><b className="font-semibold text-keyword">“{w.w}”</b> in {w.n} of {KEYWORDS.size} pieces</p>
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
      {at === 0 ? <><Field lit={KEYWORDS.lit} ms={500} /></> : (
        <div className="grid grid-cols-2 gap-[1.4em]">
          {([["Vector search", place, "border-meaning", "text-meaning"], ["Keyword search", keywordPlace, "border-keyword", "text-keyword"]] as const).map(([name, at, edge, ink], i) => (
            <div key={name} className={cn("sc-in border-t-2 pt-[0.6em]", edge)} style={wait(i * 350)}>
              <p className={cn("font-semibold", ink)}>{name}</p>
              <p className="mt-[0.3em] text-[1.6em] leading-tight font-semibold">Place {at}</p>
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
              <div key={name}><dt className={cn("font-semibold", ink)}>{name}</dt><dd><Say tone={p > 0 && p <= 3 ? "ok" : "bad"}>{p ? `place ${p}` : "not found"}</Say></dd></div>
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
      <ResultList of={id === "vector" ? "meaning" : "keyword"} right={RIGHT} ms={at === 3 ? 0 : -1200} rows={lists[id].map((r) => ({
        page: r.page, name: short(r.page), place: r.place, end: <span data-flip={at === 3 ? `${id}-${r.page}` : undefined} className="inline-block">{points(r.place)}</span>,
      }))} />
    </section>
  );
  return (
    <div className="flex flex-col gap-[1.6em]">
      {at === 4 && stacked ? null : <div className={cn("sc-soft grid gap-[1.4em] @lg:grid-cols-2 max-[899px]:gap-[0.8em]", at === 4 && "opacity-50")}>{list("vector")}{list("keyword")}</div>}
      <div className="min-h-[13em] max-[899px]:min-h-0">
        {at === 4 ? (
          <div data-now><ResultList of="position" title="Both lists, points added" right={RIGHT} rows={joined.map((h, i) => {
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
      <Title>{name}: right page in the first three</Title>
      <Bars label="7.4em" room="4.8em" thick="2.4em" gap="1.4em" step={450} rows={[
        { label: "Vector search", value: c.before / c.n, text: `${c.before} of ${c.n}`, tone: "meaning" },
        { label: "Both, joined", value: c.after / c.n, strong: true, text: `${c.after} of ${c.n}` },
      ]} />
    </div>
  );
};
/** Where the right page was, and where a reranker put it. */
const Moves = ({ rows, tone }: { rows: { question: string; from: number; to: number }[]; tone: "ok" | "bad" }) => (
  <div className="mx-auto max-w-[36em]">
    <Title>Place of the right page</Title>
    <ul>
      {rows.map((r, i) => (
        <li key={r.question} className="sc-in flex flex-wrap items-center justify-between gap-x-[1.2em] gap-y-[0.3em] border-b py-[0.7em] last:border-b-0" style={wait(i * 300)}>
          <span className="font-medium">{r.question}</span>
          <span className="flex items-center gap-[0.6em] text-[1.25em] font-semibold tabular-nums"><span className="text-muted-foreground">{r.from}</span><ArrowRightIcon role="img" aria-label="now" className="size-[0.9em] text-muted-foreground" /><Say tone={tone}>{r.to}</Say></span>
        </li>
      ))}
    </ul>
    <Note className="mt-[1em]">{tone === "ok" ? "Before and after the reranker, a small free model on a laptop." : "We tried another small reranker too. It helped neither the plain questions nor the codes."}</Note>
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
        <div className="min-h-[9.5em] max-[899px]:min-h-0">
          {at === 3 ? <div data-now><ResultList of="position" title="Both lists, points added" right={right} rows={[...last.pages.map((page, i) => ({ page, name: page === wins ? <b className="font-semibold">{titleOf[page]}</b> : titleOf[page]!, place: i + 1 })), { page: right, name: titleOf[right]!, place: last.place, end: <span className="t-small text-bad">left out</span> }]} /></div> : null}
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
  if (at >= 6) return at === 6 ? <Moves key="plain" rows={MOVED.plain} tone="ok" /> : <Moves key="code" rows={MOVED.code} tone="bad" />;
  const box = "h-[2.1em] max-[899px]:h-[1.5em] rounded-[0.25rem] border";
  return (
    <div className="grid items-center gap-[1.1em] @lg:grid-cols-[1fr_auto_1fr_auto_1fr] max-[899px]:gap-[0.3em]">
      <div><p className="mb-[0.6em] font-semibold max-[899px]:mb-[0.3em]">Best 20 pieces</p><ul aria-hidden="true" className="grid grid-cols-10 gap-[0.35em] @lg:grid-cols-5">{range(20).map((i) => <li key={i} className={cn("sc-in", box, [4, 9, 13].includes(i) ? "border-foreground bg-foreground" : "border-control-border bg-card")} style={wait(i * 25)} />)}</ul></div>
      <span aria-hidden="true" className="text-center text-muted-foreground @max-lg:rotate-90">→</span>
      <div className="sc-in" style={wait(500)}><Frame name="Reranker" className="bg-card"><p>Reads the question and one piece, 20 times</p></Frame></div>
      <span aria-hidden="true" className="text-center text-muted-foreground @max-lg:rotate-90">→</span>
      <div><p className="mb-[0.6em] font-semibold max-[899px]:mb-[0.3em]">The new best three</p><ul aria-hidden="true" className="grid grid-cols-10 gap-[0.35em] @lg:grid-cols-5">{range(3).map((i) => <li key={i} className={cn("sc-in border-foreground bg-foreground", box)} style={wait(950 + i * 180)} />)}</ul></div>
    </div>
  );
}
