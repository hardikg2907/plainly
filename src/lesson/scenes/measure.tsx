import { CheckIcon, EyeIcon, UserIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { ASKED, GROUP_MRR, KINDS, MODEL as model, MOVED as moved, MRR, PAGE, PLACES, RECALL, TOP3 } from "./measure.data";
import { piles } from "./piles";
import { BASE, USE } from "./rag-base";
import { Ask, Bars, Dots, Frame, Mark, Note, Paper, range, Reply, Say, Title, wait } from "./shapes";
import { Sketch } from "./sketch";

const text = (i: number) => ASKED[i]!.text;
/** Real questions that make one of the two searches look good. */
const LIKED = { old: [2, 3, 7], fresh: [17, 37, 22] };
const SET = [0, 4, 37];
export function Examples({ at }: { at: number }) {
  if (at === 4) return (
    <div>
      <p className="grid grid-cols-[1.4fr_1fr_1fr] gap-[0.8em] border-b-[1.5px] border-muted-foreground pb-[0.5em] font-semibold"><span>Question</span><span>Old</span><span>New</span></p>
      <ul>
        {SET.map((q, i) => (
          <li key={q} className="grid min-h-[4.6em] grid-cols-[1.4fr_1fr_1fr] items-center gap-[0.8em] border-b py-[0.6em] max-[899px]:min-h-[3.6em] max-[899px]:py-[0.45em]">
            <span>{text(q)}</span>
            {[0, 1].map((side) => <span key={side} className="sc-in grid h-[2.2em] place-items-center rounded-md border border-dashed border-control-border text-muted-foreground" style={wait(i * 180 + side * 90)}>?</span>)}
          </li>
        ))}
      </ul>
      <Note className="mt-[1em]">Each search gets every question.</Note>
    </div>
  );
  if (at >= 2) return (
    <div>
      <p className="grid grid-cols-[1.4fr_1fr] gap-[1em] border-b-[1.5px] border-muted-foreground pb-[0.5em] font-semibold"><span>Question</span><span>{at === 3 ? "Right page" : ""}</span></p>
      <ul>
        {SET.map((q, i) => (
          <li key={q} className={cn("grid min-h-[4.6em] max-[899px]:min-h-[3.6em] max-[899px]:py-[0.45em] grid-cols-[1.4fr_1fr] items-center gap-[1em] border-b py-[0.7em]", at === 2 && "sc-in")} style={wait(i * 180)}>
            <span>{text(q)}</span>
            {at === 3 ? <span className="sc-left font-semibold" style={wait(i * 350)}>{ASKED[q]!.right}</span> : <span aria-hidden="true" className="h-[2.2em] rounded-md border border-dashed border-control-border" />}
          </li>
        ))}
      </ul>
      <Note className="mt-[1em]">Three of your {ASKED.length} questions.</Note>
    </div>
  );
  const side = (name: string, qs: number[], method: "meaning" | "position") => (
    <section className="sc-in">
      <h3 className={cn("border-b-2 pb-[0.4em] font-semibold", method === "meaning" ? "border-meaning text-meaning" : "border-foreground")}>{name}</h3>
      <ul>{qs.map((q, i) => <li key={q} className="sc-in min-h-[5.2em] border-b py-[0.6em]" style={wait(150 + i * 150)}><p>{text(q)}</p><Say tone="ok" className="t-small mt-[0.15em]">rank {PLACES[method][q]}</Say></li>)}</ul>
    </section>
  );
  return (
    <div className="grid grid-cols-2 gap-[1.6em] max-[899px]:gap-[1em]">
      {side("New search", LIKED.fresh, "position")}
      {at === 1 ? side("Old search", LIKED.old, "meaning") : null}
    </div>
  );
}

const passes = (method: "meaning" | "position") => PLACES[method].map((p) => p > 0 && p <= 3);
const old = passes("meaning"), fresh = passes("position");
const Box = ({ ok, on = true, ms }: { ok: boolean; on?: boolean; ms: number }) => {
  const Icon = ok ? CheckIcon : XIcon;
  return (
    <span className={cn("sc-soft block", !on && "opacity-20")}>
      <i className={cn("sc-in grid h-[1.7em] place-items-center rounded-[0.25rem] border", ok ? "border-good bg-good-soft text-good" : "border-bad bg-bad-soft text-bad")} style={wait(ms)}><Icon strokeWidth={3} className="size-[0.85em] max-w-full" /></i>
    </span>
  );
};
/** The same question stands in the same column of both rows. A long list goes on in a second block. */
const Pairs = ({ qs, columns, second, only }: { qs: number[]; columns: number; second: boolean; only: boolean }) => (
  <div aria-hidden="true" className="flex flex-col gap-[1.3em]">
    {range(Math.ceil(qs.length / columns)).map((b) => {
      const part = qs.slice(b * columns, (b + 1) * columns);
      const row = (name: string, list: boolean[], ms: number) => (
        <div className="grid grid-cols-[2.6em_1fr] items-center gap-[0.3em]">
          <span className="t-small font-medium">{name}</span>
          <div className="grid gap-[0.2em]" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>{part.map((q, i) => <Box key={q} ok={list[q]!} on={!only || old[q] !== fresh[q]} ms={ms + i * 18} />)}</div>
        </div>
      );
      return <div key={b} className="flex flex-col gap-[0.25em]">{row("Old", old, b * 300)}{second ? row("New", fresh, b * 300) : <div className="h-[1.7em]" />}</div>;
    })}
  </div>
);
const Count = ({ name, n, of, ms }: { name: string; n: number; of: number; ms?: number }) => (
  <p className={cn(ms !== undefined && "sc-in")} style={wait(ms ?? 0)}><span className="block font-medium">{name}</span><b className="text-[1.6em] leading-tight font-semibold">{n}</b> of {of}</p>
);
const hits = (list: boolean[]) => list.filter(Boolean).length;

const Places = ({ q }: { q: number }) => {
  const p = PLACES.meaning[q]!, ok = p <= 3;
  return (
    <section className="sc-in">
      <Ask>{text(q)}</Ask>
      <div className="mt-[0.8em] flex flex-wrap items-center gap-[0.4em]">
        {range(5).map((k) => <span key={k} className={cn("grid size-[2.2em] place-items-center rounded-md border font-medium", k < 3 ? "border-muted-foreground bg-card" : "border-dashed border-control-border text-muted-foreground", k + 1 === p && (ok ? "border-good bg-good-soft font-bold text-good" : "border-solid border-bad bg-bad-soft font-bold text-bad"))}>{k + 1}</span>)}
        <Say tone={ok ? "ok" : "bad"} className="ml-[0.6em]" ms={450}>{ok ? "counts" : "does not count"}</Say>
      </div>
    </section>
  );
};
const Side = ({ better, ms }: { better: boolean; ms?: number }) => {
  const Icon = better ? CheckIcon : XIcon;
  return (
    <span className={cn("grid aspect-square w-full max-w-[2.4em] place-items-center rounded-full border-[1.5px]", better ? "border-good bg-good-soft text-good" : "border-dashed border-bad bg-bad-soft text-bad", ms !== undefined && "sc-drop")} style={ms === undefined ? undefined : wait(ms)}>
      <Icon strokeWidth={3} className="size-[55%]" />
    </span>
  );
};
const SideKey = () => (
  <p className="t-small flex gap-[1.4em] font-medium">
    <span className="flex items-center gap-[0.4em]"><span className="w-[1.4em]"><Side better /></span>better</span>
    <span className="flex items-center gap-[0.4em]"><span className="w-[1.4em]"><Side better={false} /></span>worse</span>
  </p>
);
/** 1 is a coin that shows “better”. */
const THROW = "10011010110";
const THROWS = [THROW, "01001010100", "11101111101", "01101001001"];
const Row = ({ sides, ms }: { sides: string; ms?: number }) => (
  <span role="img" aria-label={`${sides.length} coins: ${sides.split("1").length - 1} better, ${sides.split("0").length - 1} worse`} className="grid flex-1 grid-cols-11 justify-items-center gap-[0.25em]">
    {[...sides].map((c, i) => <Side key={i} better={c === "1"} ms={ms === undefined ? undefined : ms + i * 40} />)}
  </span>
);
const OneThrow = () => {
  const n = moved.better + moved.worse;
  return (
    <div className="mx-auto flex max-w-[34em] flex-col gap-[1.6em]">
      <section><p className="mb-[0.6em] font-semibold">{n} questions that changed</p><div className="flex"><Row sides={"1".repeat(moved.better) + "0".repeat(moved.worse)} /></div></section>
      <section><p className="mb-[0.6em] font-semibold">One throw of {n} coins</p><div className="flex"><Row sides={THROW} ms={200} /></div></section>
      <SideKey />
    </div>
  );
};
const Throws = () => (
  <div className="mx-auto flex max-w-[34em] flex-col gap-[1em] max-[899px]:gap-[0.5em]">
    <p className="font-semibold">Four throws of {THROW.length} coins</p>
    <ul className="flex flex-col gap-[0.6em] max-[899px]:gap-[0.2em]">
      {THROWS.map((sides, i) => {
        const up = sides.split("1").length - 1, side = Math.max(up, sides.length - up), far = side >= moved.better;
        return (
          <li key={sides} className={cn("sc-in rounded-lg border-[1.5px] px-[0.6em] py-[0.5em] max-[899px]:py-[0.25em]", far ? "border-foreground bg-card" : "border-transparent")} style={wait(i * 300)}>
            <div className="flex"><Row sides={sides} /></div>
            <p className={cn("t-small mt-[0.3em]", far ? "font-semibold" : "text-muted-foreground")}>{far ? `One side ${side} times: ${moved.better} or more` : `One side ${side} times`}</p>
          </li>
        );
      })}
    </ul>
    <SideKey />
  </div>
);
const TopThree = () => (
  <div className="mx-auto flex max-w-[34em] flex-col gap-[0.8em]">
    <Ask>{text(0)}</Ask>
    <ol className="flex flex-col gap-[0.4em]">
      {TOP3.map((p, i) => (
        <li key={p.title} className="sc-in flex flex-wrap items-center justify-between gap-x-[0.8em] rounded-lg border bg-card px-[0.8em] py-[0.5em]" style={wait(i * 180)}>
          <span><b className="mr-[0.6em] font-semibold">{i + 1}</b>{p.title}</span>
          <Say tone={p.right ? "ok" : "bad"}>{p.right ? "right" : "not right"}</Say>
        </li>
      ))}
    </ol>
    <p className="sc-fade text-center text-[1.2em]" style={wait(700)}>precision@3 = <b className="font-semibold">{TOP3.filter((p) => p.right).length} of {TOP3.length}</b></p>
  </div>
);
export function Run({ at }: { at: number }) {
  if (at < 2) return (
    <div className="mx-auto flex min-h-[15em] max-w-[34em] flex-col gap-[2em]">
      <Places q={0} />
      {at === 1 ? <Places q={5} /> : null}
    </div>
  );
  if (at === 3) return <TopThree />;
  if (at === 6) return <OneThrow />;
  if (at === 7) return <Throws />;
  if (at === 8) return (
    <div className="mx-auto flex min-h-[15em] max-w-[34em] flex-col gap-[2em]">
      <Places q={0} />
      <Places q={14} />
    </div>
  );
  if (at === 9) return (
    <div>
      <Title>Points for the rank of the right page</Title>
      <Bars label="5em" room="2.8em" thick="1.7em" gap="0.7em" step={120} rows={([["Rank 1", "1", 1], ["Rank 2", "1/2", 1 / 2], ["Rank 3", "1/3", 1 / 3], ["Rank 4", "1/4", 1 / 4], ["Not found", "0", 0]] as const).map(([label, p, value]) => ({ label, value, text: p }))} />
    </div>
  );
  if (at === 10) return (
    <div key="average">
      <Title>MRR of {ASKED.length} questions</Title>
      <Bars label="6em" room="4em" thick="2.4em" gap="1.4em" step={350} rows={[{ label: "Old search", value: MRR.meaning, text: MRR.meaning.toFixed(2), tone: "meaning" }, { label: "New search", value: MRR.position, text: MRR.position.toFixed(2) }]} />
    </div>
  );
  if (at === 11) return (
    <div key="groups" className="flex flex-col gap-[2em] max-[899px]:gap-[1.2em]">
      {([["MRR for codes", "code"], ["MRR for plain questions", "plain"]] as const).map(([name, kind], i) => (
        <section key={kind}>
          <Title className="max-[899px]:mb-[0.5em]!">{name}</Title>
          <Bars label="6em" room="4em" thick="1.9em" gap="0.6em" ms={i * 450} step={150} rows={[{ label: "Old search", value: GROUP_MRR[kind].meaning, text: GROUP_MRR[kind].meaning.toFixed(2), tone: "meaning" }, { label: "New search", value: GROUP_MRR[kind].position, text: GROUP_MRR[kind].position.toFixed(2) }]} />
        </section>
      ))}
    </div>
  );
  return (
    <div>
      <Title>Right page in the top 3</Title>
      <div className="mb-[1.4em] grid grid-cols-2 gap-[1em]">
        <Count name="Old search" n={hits(old)} of={old.length} />
        {at >= 4 ? <Count name="New search" n={hits(fresh)} of={fresh.length} ms={0} /> : null}
      </div>
      <Pairs qs={range(old.length)} columns={19} second={at >= 4} only={at === 5} />
      <Note className="mt-[1.2em]">Each column is one question.</Note>
    </div>
  );
}

const m = RECALL.meaning, j = RECALL.position;
const TOTAL = m.code.n + m.plain.n, TEST = m.code.n / TOTAL;
const mixed = (r: typeof m, codes: number) => (1 - codes) * (r.plain.hits / r.plain.n) + codes * (r.code.hits / r.code.n);
const PLAIN = KINDS.flatMap((k, i) => (k === "plain" ? [i] : []));
const Score = ({ codes }: { codes: number }) => {
  const rows = [["Old search", mixed(m, codes), "old"], ["New search", mixed(j, codes), "new"]] as const, best = Math.max(...rows.map((r) => r[1]));
  return (
    <Bars glide label="6em" room="8em" gap="0.7em" thick="2.1em" rows={rows.map(([label, value, id]) => ({
      id, label, value, strong: value === best, tone: id === "old" ? "meaning" as const : "ink" as const,
      text: <>{Math.round(100 * value)}%{value === best ? <Say tone="ok" className="ml-[0.7em]">higher</Say> : null}</>,
    }))} />
  );
};
const Key = ({ dark, children }: { dark?: boolean; children: string }) => <span className="t-small inline-flex items-center gap-[0.4em]"><i aria-hidden="true" className={cn("size-[0.85em] rounded-[0.15em] border", dark ? "border-foreground bg-foreground" : "border-control-border bg-card")} />{children}</span>;
/** The list is made of boxes, and the customers are people, so nobody takes one for the other. */
const Listed = () => (
  <section className="sc-in">
    <p className="mb-[0.5em] flex flex-wrap items-baseline justify-between gap-x-[1em]"><b className="font-semibold">Your {TOTAL} test questions</b><span className="flex gap-[1em]"><Key dark>{`${m.code.n} codes`}</Key><Key>{`${m.plain.n} plain`}</Key></span></p>
    <div aria-hidden="true" className="grid grid-cols-19 gap-[0.25em]">{range(TOTAL).map((i) => <i key={i} className={cn("h-[1.1em] rounded-[0.2rem] border", i < m.code.n ? "border-foreground bg-foreground" : "border-control-border bg-card")} />)}</div>
  </section>
);
const People = ({ codes }: { codes: number }) => (
  <section className="sc-in">
    <p className="mb-[0.5em] flex flex-wrap items-baseline justify-between gap-x-[1em]"><b className="font-semibold">10 customers</b><span className="flex gap-[1em]"><Key dark>{`${codes} ${codes === 1 ? "asks" : "ask"} about a code`}</Key><Key>{`${10 - codes} plain`}</Key></span></p>
    <div aria-hidden="true" className="grid grid-cols-10 gap-[0.4em]">{range(10).map((i) => <span key={i} className={cn("grid h-[2.3em] place-items-center rounded-full border", i < codes ? "border-foreground bg-foreground text-background" : "border-control-border bg-card text-muted-foreground")}><UserIcon strokeWidth={2} className="size-[1.2em]" /></span>)}</div>
  </section>
);
const WINS = range(11).find((i) => mixed(j, i / 10) > mixed(m, i / 10))!;
const percent = (r: { hits: number; n: number }) => `${Math.round((100 * r.hits) / r.n)}%`;
const Sum = ({ name, r, quiet }: { name: string; r: typeof m; quiet?: boolean }) => (
  <section className={cn("sc-in rounded-lg border bg-card px-[1em] py-[0.7em]", quiet && "text-muted-foreground")}>
    <p className="font-semibold">{name}: {percent(r.code)} for codes, {percent(r.plain)} for plain questions</p>
    <p className="mt-[0.3em] text-[1.2em]">(1 × {percent(r.code)} + 9 × {percent(r.plain)}) ÷ 10 = <b className="font-semibold">{Math.round(100 * mixed(r, 0.1))}%</b></p>
  </section>
);
function Sums10({ both }: { both: boolean }) {
  return (
    <div className="flex flex-col gap-[1em]">
      <People codes={1} />
      <Sum name="Old search" r={m} quiet={both} />
      {both ? <Sum name="New search" r={j} /> : null}
      {both ? <Say tone="ok" className="justify-center" ms={500}>The old search is higher</Say> : null}
    </div>
  );
}
function Weigh({ at }: { at: number }) {
  const [chosen, setChosen] = useState(1);
  const people = at === 6 ? chosen : at === 10 ? WINS : 1, codes = at < 5 ? TEST : people / 10;
  return (
    <div>
      <Title>{at < 5 ? "Recall@3 for your test set" : "Recall@3 for these customers"}</Title>
      <Score codes={codes} />
      <div className="mt-[2em] flex min-h-[13em] flex-col gap-[1.6em] max-[899px]:mt-[1em] max-[899px]:min-h-[9.5em] max-[899px]:gap-[0.8em]">
        {at < 5 ? <Listed /> : null}
        {at >= 4 ? <div data-flip="people"><People codes={people} /></div> : null}
        {at === 6 ? (
          <div className="px-[0.6em] pt-[0.6em]">
            <Slider min={0} max={10} step={1} value={[chosen]} onValueChange={([v]) => setChosen(v!)} thumbLabel="How many of 10 customers ask about a code" />
            <p aria-live="polite" className="sr-only">Old search: {Math.round(100 * mixed(m, codes))}%, new search: {Math.round(100 * mixed(j, codes))}%</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
export function Mix({ at }: { at: number }) {
  if (at === 0) return <div><Title>Recall@3</Title><Score codes={TEST} /></div>;
  if (at === 1) return (
    <div className="flex flex-col gap-[2em] max-[899px]:gap-[1.2em]">
      {([["Codes", "code"], ["Plain questions", "plain"]] as const).map(([name, kind], i) => (
        <section key={kind}>
          <Title className="max-[899px]:mb-[0.5em]!">{name}</Title>
          <Bars label="6em" room="5em" thick="1.9em" gap="0.6em" ms={i * 450} step={150} rows={[{ label: "Old search", value: m[kind].hits / m[kind].n, text: `${m[kind].hits} of ${m[kind].n}`, tone: "meaning" }, { label: "New search", value: j[kind].hits / j[kind].n, text: `${j[kind].hits} of ${j[kind].n}` }]} />
        </section>
      ))}
    </div>
  );
  if (at === 8 || at === 9) return <Sums10 both={at === 9} />;
  if (at === 7) return (
    <div>
      <Title>Plain questions</Title>
      <div aria-hidden="true" className="grid grid-cols-14 gap-[0.3em]">
        {range(PLAIN.length * 4).map((i) => <i key={i} className={cn("h-[1.9em] rounded-[0.25rem] border", i < PLAIN.length ? "border-foreground bg-foreground" : "sc-in border-dashed border-control-border")} style={wait(200 + i * 10)} />)}
      </div>
      <p className="mt-[1em] flex gap-[1.4em]"><Key dark>{`${PLAIN.length} you have`}</Key><Key>more to add</Key></p>
    </div>
  );
  return <Weigh at={at} />;
}

/** The page as the test sent it: its whole text, with the headings on their own lines. */
/** Every sentence of the prompt, as the model got it. */
const Prompt = () => (
  <div className="flex flex-col gap-[0.6em] max-[899px]:gap-[0.3em] max-[899px]:text-[0.875em] max-[899px]:[&_*]:leading-snug max-[899px]:[&_.t-small]:text-[0.875em]">
    <p className="t-small text-muted-foreground">{BASE} {USE}</p>
    <Paper title={PAGE.title} className="t-small max-[899px]:py-[0.25em]">
      {PAGE.body.split("\n\n").map((part) => {
        const [head, ...rest] = part.split("\n"), [before, after] = rest.join(" ").split("14 days");
        // A phone has room only for the sections that say how long a customer has.
        return <span key={head} className={cn("mt-[0.35em] block first:mt-0", !part.includes("days of delivery") && !part.includes("14 days") && "max-[899px]:hidden")}><b className="font-semibold">{head!.replace("## ", "")}.</b> {before}{after === undefined ? null : <><Mark>14 days</Mark>{after}</>}</span>;
      })}
    </Paper>
    <Ask>{model.question}</Ask>
  </div>
);
/** The one sentence of the page that the answer is checked against. */
const Rule = () => <Paper title={PAGE.title}>Opened headphones and earbuds have a shorter window of <Mark>14 days</Mark>, because we cannot resell them.</Paper>;
const STOPS = ["Change", "Test", "Compare", "Add the mistake"];
/** The circle is whole from the start, so the last stop only takes its place on it. */
const Loop = ({ all, aside = false }: { all: boolean; aside?: boolean }) => {
  const narrow = useMedia(STACKED), width = narrow ? 360 : 600, height = narrow ? 270 : 340;
  const cx = width / 2, cy = height / 2, rx = narrow ? 105 : 190, ry = height / 2 - 40, w = narrow ? 134 : 176;
  const on = (turn: number) => [cx + rx * Math.cos(turn), cy + ry * Math.sin(turn)] as const;
  const quarter = (i: number) => -Math.PI / 2 + (i * Math.PI) / 2;
  return (
    <Sketch view={{ width, height }} label={`A circle: ${STOPS.slice(0, all ? 4 : 3).join(", ")}, and then again from the start.`} className="border-0 bg-transparent">
      {(size) => (
        <>
          {STOPS.map((name, i) => {
            const [x1, y1] = on(quarter(i)), [x2, y2] = on(quarter(i + 1)), middle = quarter(i + 0.5), [x, y] = on(middle);
            const lean = (Math.atan2(ry * Math.cos(middle), -rx * Math.sin(middle)) * 180) / Math.PI;
            return (
              <g key={name}>
                <path d={`M${x1} ${y1}A${rx} ${ry} 0 0 1 ${x2} ${y2}`} pathLength={1} fill="none" strokeWidth="2" className="sc-line stroke-muted-foreground" style={wait(i * 180)} />
                <path d="M-6 -7L6 0L-6 7" transform={`translate(${x} ${y}) rotate(${lean})`} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="stroke-muted-foreground" />
              </g>
            );
          })}
          {STOPS.slice(0, all ? 4 : 3).map((name, i) => {
            const [x, y] = on(quarter(i)), fresh = i === 3 && !aside;
            return (
              <g key={name} className="sc-in" style={wait(fresh ? 150 : i * 180)}>
                <rect x={x - w / 2} y={y - 26} width={w} height="52" rx="8" strokeWidth={fresh ? 2.5 : 1.5} className={cn("fill-card", fresh ? "stroke-foreground" : "stroke-muted-foreground")} />
                <text x={x} y={y} dy="0.35em" textAnchor="middle" fontSize={narrow ? 16 : size(18)} className="fill-foreground font-semibold">{name}</text>
              </g>
            );
          })}
        </>
      )}
    </Sketch>
  );
};
/** The answer whose check by the judge was wrong. */
const MISSED = 11;
const Checks = ({ name, seen, wrong, ms = 0 }: { name: string; seen: readonly number[]; wrong?: boolean; ms?: number }) => (
  <section>
    <p className="mb-[0.6em] font-semibold">{name}</p>
    <div aria-hidden="true" className="grid grid-cols-10 gap-[0.4em]">
      {range(20).map((i) => (
        <span key={i} className={cn("grid h-[2.1em] place-items-center rounded-lg rounded-br-[0.1rem] border bg-card", wrong && i === MISSED ? "border-2 border-bad bg-bad-soft text-bad" : "border-control-border")}>
          {seen.includes(i) ? (wrong && i === MISSED ? <XIcon strokeWidth={3} className="size-[1.1em]" /> : <EyeIcon strokeWidth={2.2} className="sc-fade size-[1.1em]" style={wait(ms + i * 20)} />) : null}
        </span>
      ))}
    </div>
  </section>
);
const Readers = ({ at }: { at: number }) => (
  <div className="mx-auto flex max-w-[34em] flex-col gap-[1.6em] max-[899px]:gap-[1em]">
    <Checks name={at === 5 ? "You read some of its checks" : "You read some answers"} seen={at === 5 ? [3, MISSED, 17] : [3, 11, 17]} wrong={at === 5} />
    {at >= 4 ? (
      <>
        <p className="sc-in text-center font-medium">Page + answer → judge → backed, or not</p>
        <Checks name="The LLM judge checks all" seen={range(20)} wrong={at === 5} ms={300} />
      </>
    ) : null}
    <p className="t-small flex flex-wrap justify-center gap-x-[1.4em] font-medium">
      <span className="flex items-center gap-[0.4em]"><EyeIcon aria-hidden="true" className="size-[1.2em]" />checked</span>
      {at === 5 ? <span className="flex items-center gap-[0.4em] text-bad"><XIcon aria-hidden="true" strokeWidth={3} className="size-[1.2em]" />you disagree with the judge</span> : null}
    </p>
  </div>
);
export function Answers({ at }: { at: number }) {
  if (at >= 6) return (
    <div className="mx-auto flex max-w-[34em] flex-col items-center gap-[1em]">
      <div className="w-full"><Loop all={at >= 7} aside={at === 8} /></div>
      {at === 8 ? <p className="sc-in rounded-lg border-2 border-dashed border-foreground bg-card px-[1em] py-[0.6em] text-center font-semibold">Questions that you keep aside: check them last</p> : null}
    </div>
  );
  if (at >= 3) return <Readers at={at} />;
  return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1.4em] max-[899px]:gap-[0.9em]">
      {at === 0 ? <Frame id="prompt" className="sc-in bg-card max-[899px]:pt-[0.35em] max-[899px]:pb-[0.35em] max-[899px]:[&>p]:mb-[0.25em]"><Prompt /></Frame> : null}
      {at === 1 ? (
        <>
          <Ask>{model.question}</Ask>
          <Dots per={10} piles={[{ key: "14", label: "14 days", tone: "ok" }, { key: "30", label: "30 days", tone: "bad" }]} states={[{ "14": piles(model.page)["14"], "30": piles(model.page)["30"] }]} />
        </>
      ) : null}
      {at === 2 ? (
        <>
          <Rule />
          <div className="flex flex-col items-start gap-[0.9em]">
            <div className="sc-in text-[1.1em]"><Reply>“You have <Mark>30 days</Mark> to return the earbuds.”</Reply></div>
            <p className="sc-stamp rounded-md border-[1.5px] border-bad px-[0.7em] py-[0.2em]" style={wait(600)}><Say tone="bad">The page says something else</Say></p>
          </div>
        </>
      ) : null}
    </div>
  );
}
