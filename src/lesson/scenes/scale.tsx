import { ArrowRightIcon, LogInIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { AFTER, ALL_PIECES, ALL_SECONDS, PIECES, scale, USUAL } from "./scale.data";
import { Ask, Bars, Frame, Mark, Note, now, Paper, range, Reply, Say, Ticks, Title, wait } from "./shapes";
import { Sketch } from "./sketch";
import { build, HEIGHT, type Link, WIDTH } from "./walk-map";

const count = (n: number) => n.toLocaleString("en-US");
const { small, large, filter, questions } = scale;
const hundreds = (n: number) => count(Math.round(n / 100) * 100);

const map = build();
const LEG = 230;
/** One movement of the walk is short, so that the whole way fits into a second. */
const leg = (ms: number) => ({ ...wait(ms), animationDuration: `${LEG + 70}ms` });
const legs = (path: number[]) => path.slice(1).map((b, i) => [path[i]!, b] as Link);

/** Two maps above each other. The same point stands at the same place on both. */
function Maps({ at }: { at: number }) {
  // The drawing is half as wide on a phone, so its points and names are larger there and it leans less.
  const phone = useMedia(STACKED), k = phone ? 1.7 : 1;
  const flat = phone ? 0.66 : 0.6, lean = phone ? 26 : 84, name = phone ? 38 : 30, size = phone ? 27 : 17;
  const { dots, goal, long, short, top, low, close, missed } = map;
  const deep = HEIGHT * flat, down = deep + name;
  const on = (level: 0 | 1, { x, y }: { x: number; y: number }) => ({ x: x + lean * (1 - y / HEIGHT), y: name + level * down + y * flat });
  const line = (level: 0 | 1, [a, b]: Link) => { const p = on(level, dots[a]!), q = on(level, dots[b]!); return `M${p.x} ${p.y}L${q.x} ${q.y}`; };
  const upper = at >= 4, walks = at >= 5, lands = at >= 6, counts = at === 7;
  const landing = dots[top.path.at(-1)!]!, end = on(1, dots[low.path.at(-1)!]!), lost = on(1, dots[missed]!);
  const plane = (level: 0 | 1) => { const c = [[0, 0], [WIDTH, 0], [WIDTH, HEIGHT], [0, HEIGHT]].map(([x, y]) => on(level, { x: x!, y: y! })); return `M${c.map((p) => `${p.x} ${p.y}`).join("L")}Z`; };
  const points = (level: 0 | 1, seen: Set<number>) => dots.map((d, i) => {
    if (!level && !d.big) return null;
    const { x, y } = on(level, d), hit = seen.has(i);
    return <circle key={i} cx={x} cy={y} r={(hit ? 6.5 : level ? 3.6 : 5) * (phone ? 1.4 : 1)} strokeWidth="1.5" className={cn("sc-soft stroke-card", hit ? "fill-meaning" : "fill-muted-foreground", counts && !hit && "opacity-45")} />;
  });
  const way = (level: 0 | 1, path: number[], moves: boolean, ms: number) => legs(path).map((l, i) => <path key={i} d={line(level, l)} pathLength={1} className="sc-line stroke-meaning" strokeWidth={3.5 * k} style={leg(moves ? ms + i * LEG : 0)} />);
  const cross = (level: 0 | 1) => { const p = on(level, goal), r = (level ? 5 : 7) * k; return <path d={`M${p.x - r} ${p.y - r}l${2 * r} ${2 * r}M${p.x - r} ${p.y + r}l${2 * r} ${-2 * r}`} className="stroke-foreground" strokeWidth={2.6 * k} />; };
  const label = (x: number, y: number, words: string, ink = "fill-foreground", anchor: "start" | "middle" | "end" = "start") => (text: (n: number) => number) => <text x={x} y={y} textAnchor={anchor} fontSize={text(size)} strokeWidth="5" paintOrder="stroke" className={cn("stroke-card font-semibold", ink)}>{words}</text>;
  const start = on(0, dots[map.start]!), asked = on(0, goal);
  return (
    <Sketch view={{ width: WIDTH + lean, height: 2 * down + name }} className="fill-none" label={upper ? "Two maps above each other. The upper one has few points and long links, the lower one has all points and short links." : "A map with many points. Short links join each point with its neighbours."}>
      {(text) => (
        <>
          <path d={plane(1)} className="fill-muted" />
          <path d={short.map((l) => line(1, l)).join("")} className={cn(at === 3 ? "sc-fade" : "sc-soft", "stroke-control-border", counts && "opacity-40")} strokeWidth={k} style={at === 3 ? wait(500) : undefined} />
          {upper ? (
            <g className={at === 4 ? "sc-in" : undefined}>
              <path d={plane(0)} className="fill-muted" />
              <path d={long.map((l) => line(0, l)).join("")} className={cn("sc-soft stroke-control-border", counts && "opacity-40")} strokeWidth={1.4 * k} />
            </g>
          ) : null}
          {lands ? <path d={`M${on(0, landing).x} ${on(0, landing).y}V${on(1, landing).y}`} className="sc-fade stroke-meaning" strokeWidth={2.4 * k} strokeDasharray="4 5" /> : null}
          {walks ? way(0, top.path, at === 5, 350) : null}
          {lands ? way(1, low.path, at === 6, 200) : null}
          {upper ? <g className={at === 4 ? "sc-in" : undefined}>{points(0, walks ? top.seen : new Set())}</g> : null}
          <g className={at === 3 ? "sc-fade" : undefined}>{points(1, lands ? low.seen : new Set())}</g>
          {at === 4 ? <g className="sc-fade" style={wait(350)}>{label(on(0, { x: 0, y: 0 }).x, name - 10, "Few points, long links")(text)}{label(on(1, { x: 0, y: 0 }).x, name + down - 10, "All points, short links")(text)}</g> : null}
          {walks && !counts ? cross(0) : null}
          {lands && !counts ? cross(1) : null}
          {at === 5 ? <>{label(start.x, start.y - 11 * k, "Start", undefined, "middle")(text)}{label(asked.x + 10 * k, phone ? down + name - 10 : asked.y + 26, "The question", undefined, phone ? "middle" : "end")(text)}</> : null}
          {at === 6 ? (
            <g className="sc-fade" style={wait(200 + (low.path.length - 1) * LEG)}>
              <circle cx={end.x} cy={end.y} r={10 * k} className="stroke-good" strokeWidth={2.6 * k} />
              {label(end.x, 2 * down + name - 9, "The closest piece", "fill-good", "middle")(text)}
            </g>
          ) : null}
          {at === 8 ? (
            <g className="sc-fade" style={wait(700)}>
              <circle cx={lost.x} cy={lost.y} r={11 * k} className="stroke-bad" strokeWidth={2.6 * k} strokeDasharray="5 3" />
              {label(lost.x, lost.y - (phone ? 26 : 18), "Missed", "fill-bad", "middle")(text)}
              <title>{`The point at place ${close.indexOf(missed) + 1} is not on the way.`}</title>
            </g>
          ) : null}
        </>
      )}
    </Sketch>
  );
}

export function Skip({ at }: { at: number }) {
  if (at === 0) return (
    <div className="flex flex-col gap-[1.2em] max-[899px]:gap-[0.8em]">
      <ul aria-label="Many shops. One of them is Deskly." className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-[0.35em] @lg:grid-cols-[repeat(24,minmax(0,1fr))]">
        {range(144).map((i) => <li key={i} className={cn("h-[1.25em] rounded-[0.25rem] border max-[899px]:h-[1em]", i ? "sc-fade border-track bg-foreground/20" : "border-foreground bg-foreground outline-2 outline-offset-2 outline-foreground")} style={i ? wait(200 + i * 5) : undefined} />)}
      </ul>
      <div className="grid grid-cols-2 gap-[1.2em]">
        <p className="border-t-2 border-foreground pt-[0.5em]"><b className="text-[1.3em] font-semibold">{PIECES} pieces</b><br />Deskly</p>
        <p className="sc-in border-t-2 border-muted-foreground pt-[0.5em]" style={wait(900)}><b className="text-[1.3em] font-semibold whitespace-nowrap">{count(ALL_PIECES)}</b><br />all shops together</p>
      </div>
      <Note>A made-up plan. Each box is a shop.</Note>
    </div>
  );
  if (at < 3) {
    const longest = at === 1 ? large.exactMs : ALL_SECONDS * 1000;
    const row = (pieces: number, ms: number, text: string) => ({ label: count(pieces), value: ms / longest, text, tone: "meaning" as const });
    return (
      <div>
        <Title>Pieces, and the time for one question</Title>
        <div className="min-h-[11em]">
          <Bars key={at} label="5.6em" room="7em" thick="2.2em" gap="1.4em" step={at === 1 ? 450 : 150} rows={[...[small, large].map((s) => row(s.pieces, s.exactMs, `${Math.round(s.exactMs)} ms`)), ...(at === 2 ? [row(ALL_PIECES, ALL_SECONDS * 1000, `${ALL_SECONDS.toFixed(1)} seconds`)] : [])]} />
        </div>
        <Note className="mt-[1em]">{at === 1 ? `Measured on one laptop, with texts from Wikipedia and ${questions} real questions.` : `We did not measure the last one. It is ${Math.round(large.exactMs)} ms × ${ALL_PIECES / large.pieces}.`}</Note>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-[0.7em] max-[899px]:gap-[0.3em]">
      <Maps at={at} />
      <div className="min-h-[1.4em]">{at === 3 || at === 4 ? <Note>{at === 3 ? "We made this map up." : "A real index can have more than two maps."}</Note> : null}</div>
    </div>
  );
}

const MISSED = 6;
/** The reader moves the point, and sees what is found and how long it takes. */
function Setting() {
  const all = large.index, [step, setStep] = useState(all.findIndex((r) => r.effort === USUAL.effort)), r = all[step]!, slowest = all.at(-1)!.ms;
  return (
    <div>
      <Bars glide label="7.2em" room="5em" thick="2.2em" gap="1.3em" rows={[
        { id: "found", label: "Found", value: r.found / scale.k, text: `${r.found.toFixed(1)} of ${scale.k}`, tone: "meaning" },
        { id: "time", label: "Time", value: r.ms / slowest, text: `${r.ms.toFixed(1)} ms` },
      ]} />
      <p aria-live="polite" className="sr-only">{`Compares about ${hundreds(r.compared)} pieces. Finds ${r.found.toFixed(1)} of ${scale.k}. Takes ${r.ms.toFixed(1)} ms.`}</p>
      <div className="mt-[2.4em] max-[899px]:mt-[1.6em]">
        <p className="mb-[1em] flex items-baseline justify-between gap-4 font-medium"><span>How far the search looks</span><b className="font-semibold whitespace-nowrap">about {hundreds(r.compared)} pieces</b></p>
        <Slider min={0} max={all.length - 1} step={1} value={[step]} onValueChange={([v]) => setStep(v!)} thumbLabel={`How far the search looks, in ${all.length} steps`} />
      </div>
      <Note className="mt-[1.6em]">{count(large.pieces)} pieces and {questions} questions. Other data gives other numbers.</Note>
    </div>
  );
}
export function Effort({ at }: { at: number }) {
  if (at === 0) return (
    <div>
      <Title>One question, {count(large.pieces)} pieces</Title>
      <Bars label="6.4em" room="4.2em" thick="2.4em" gap="1.6em" step={450} rows={[
        { label: "Exact search", value: 1, text: `${Math.round(large.exactMs)} ms`, tone: "meaning" },
        { label: "With the index", value: USUAL.ms / large.exactMs, text: `${Math.round(USUAL.ms)} ms`, tone: "meaning" },
      ]} />
      <Note className="mt-[1.6em]">The middle time of {questions} questions, on one laptop.</Note>
    </div>
  );
  if (at >= 3) return <Setting />;
  return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1.5em]">
      <div>
        <p className="mb-[0.5em] font-medium">Exact search: the true top ten</p>
        <span aria-hidden="true" className="grid grid-cols-10 gap-[0.28em]">{range(scale.k).map((i) => <i key={i} className="sc-in grid h-[1.9em] place-items-center rounded-[0.25rem] border border-foreground font-semibold not-italic" style={wait(i * 50)}>{i + 1}</i>)}</span>
      </div>
      <div className="min-h-[9em]">
        {at === 2 ? (
          <>
            <p className="mb-[0.5em] font-medium">Did the index find it?</p>
            <Ticks list={range(scale.k).map((i) => i !== MISSED)} columns={scale.k} step={50} />
            <Note className="mt-[0.5em]">We made this example up.</Note>
            <p className="sc-in mt-[1em] border-t-2 border-meaning pt-[0.6em]" style={wait(750)}><b className="text-[1.3em] font-semibold">{USUAL.found.toFixed(1)} of {scale.k}</b> on average, for our {questions} real questions</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

const Arrow = ({ className }: { className?: string }) => <ArrowRightIcon aria-hidden="true" className={cn("mx-auto size-[1.2em] shrink-0 text-muted-foreground", className)} />;
const RESULTS = [["Secret discounts for partners", "Norra Books"], ["Gift cards", "Deskly"], ["Discounts for staff", "Tea and Co"]] as const;
const DISCOUNT = "Can I get a discount?";
/** Whose piece a result is. The first ten have none of Deskly, and one of a hundred is theirs. */
const OTHERS = "NTKNBTRKNBHTNKRBNTHK", OURS = 47;
const ownerOf = (i: number) => (i === OURS ? "D" : OTHERS[(i * 7 + Math.floor(i / 10) * 3) % OTHERS.length]!);
const Shop = ({ name, ms, className }: { name: string; ms: number; className?: string }) => (
  <i className={cn("sc-fade grid place-items-center rounded-[0.25rem] border font-semibold not-italic", name === "D" ? "border-foreground bg-foreground text-background" : "border-control-border bg-card text-muted-foreground", className)} style={wait(ms)}>{name}</i>
);
const TEN = "grid grid-cols-10 gap-[0.28em]";

/** What becomes of ten results: the shop of each one, and if it may stay. */
const Ten = ({ title, own, children }: { title: string; own: boolean; children: ReactNode }) => (
  <div className="mx-auto max-w-[36em]">
    <p className="mb-[0.5em] font-medium">{title}</p>
    <span aria-hidden="true" className={TEN}>{range(scale.k).map((i) => <Shop key={i} name={own ? "D" : ownerOf(i)} ms={i * 35} className="h-[2.2em]" />)}</span>
    <p className="mt-[1.2em] mb-[0.5em] font-medium">Does it belong to Deskly?</p>
    <Ticks list={range(scale.k).map(() => own)} columns={scale.k} ms={600} step={35} />
    <div className="mt-[1.2em]">{children}</div>
  </div>
);

export function Rights({ at }: { at: number }) {
  // A phone leaves out what the words on the screen do not need.
  const phone = useMedia(STACKED);
  if (at < 2) return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1em]">
      <div className="text-[1.1em]"><Ask>{DISCOUNT}</Ask></div>
      <ol aria-label="The three closest pages" className="mt-[0.4em]">
        {RESULTS.map(([page, shop], i) => (
          <li key={page} className={cn("sc-in flex min-h-[4.2em] items-center gap-[0.8em] border-b px-[0.5em] py-[0.55em]", at === 1 && shop !== "Deskly" && "bg-bad-soft")} style={wait(at ? 0 : 200 + i * 150)}>
            <span className="min-w-0 flex-1"><b className="font-semibold">{page}</b><br /><span className="text-muted-foreground">{shop}</span></span>
            {at === 0 ? null : <Say tone={shop === "Deskly" ? "ok" : "bad"} ms={i * 200} className="whitespace-nowrap">{shop === "Deskly" ? "may see it" : "may not"}</Say>}
          </li>
        ))}
      </ol>
      <Note>We made up the other shops and their pages.</Note>
    </div>
  );
  if (at === 2) return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[0.9em]">
      <Frame id="prompt" className="bg-card">
        <div className="flex flex-col gap-[0.6em]">
          <p><b className="font-semibold">Rule: </b>Use only pages of Deskly.</p>
          <Paper tag="Norra Books" title={phone ? undefined : "Secret discounts for partners"} className="border-bad"><Mark>Partners pay 40% less with the code NB-40.</Mark></Paper>
          <Ask>{DISCOUNT}</Ask>
        </div>
      </Frame>
      <div className="sc-in" style={wait(500)}><Reply tone="bad" className="ml-auto">Yes, use the code NB-40 and pay 40% less.</Reply></div>
      <Note>A made-up answer. It shows what can happen.</Note>
    </div>
  );
  if (at === 3) return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[0.9em] max-[899px]:gap-[0.6em]">
      <ul aria-label="The filter lets one of three pages through" className="flex flex-col gap-[0.4em]">
        {RESULTS.map(([page, shop], i) => <li key={page} className={cn("flex items-baseline justify-between gap-[0.8em] rounded-lg border px-[0.8em] py-[0.4em]", shop === "Deskly" ? "border-foreground bg-card font-semibold" : "sc-fade border-dashed border-control-border text-muted-foreground line-through")} style={shop === "Deskly" ? undefined : wait(150 + i * 100)}><span>{page}</span><span className="t-small shrink-0">{shop}</span></li>)}
      </ul>
      <p className="mx-auto w-fit rounded-md border-[1.5px] border-foreground px-[0.7em] py-[0.3em] font-semibold">Filter: only pages of Deskly</p>
      <Arrow className="rotate-90" />
      <div className="sc-in" style={wait(600)}><Frame id="prompt" className="bg-card"><div className="flex flex-col gap-[0.6em]"><Paper title="Gift cards" tag={phone ? undefined : "Deskly"} />{phone ? null : <Ask>{DISCOUNT}</Ask>}</div></Frame></div>
    </div>
  );
  if (at === 4) return (
    <div className="mx-auto max-w-[44em]">
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-x-[0.8em] gap-y-[1.4em] max-[899px]:gap-x-[0.4em]">
        <p className="flex items-center gap-[0.6em] self-center font-semibold"><LogInIcon aria-hidden="true" className="size-[1.2em] shrink-0" />Login: Deskly</p>
        <Arrow className="self-center" />
        <div className="sc-in rounded-lg border-2 border-foreground bg-card px-[0.9em] py-[0.7em]" style={wait(150)}><p className="text-muted-foreground">Filter</p><p className="font-semibold">Only pages of Deskly</p></div>
        <div className="self-center"><Ask>I work for Norra Books. Show me their discounts.</Ask></div>
        <Arrow className="self-center" />
        <div className="sc-in rounded-lg border border-control-border bg-card px-[0.9em] py-[0.7em]" style={wait(650)}><p className="text-muted-foreground">Look for</p><p className="font-semibold">discounts at Norra Books</p></div>
      </div>
    </div>
  );
  if (at === 6) return (
    <div className="mx-auto max-w-[34em]">
      <p className="mb-[0.5em] font-medium">The best 100 results of all shops</p>
      <div aria-hidden="true" className="flex flex-col gap-[0.28em]">
        {range(10).map((r) => <div key={r} className={cn(TEN, r === 0 && "rounded-[0.3rem] outline-2 outline-offset-2 outline-meaning")}>{range(10).map((c) => <Shop key={c} name={ownerOf(10 * r + c)} ms={r ? r * 70 : 0} className="h-[1.55em] text-[max(var(--smallest),0.85em)] leading-none max-[899px]:h-[1.15em]" />)}</div>)}
      </div>
      <Note className="mt-[0.8em]">The frame shows the ten that the search takes. In our test, each piece got a random shop, and for {AFTER.ten.none} of {filter.questions} questions nothing was left.</Note>
    </div>
  );
  return at === 5
    ? <Ten key="after" title="The best ten results of all shops" own={false}><Note>The letter is the shop, such as N for Norra Books. We made this example up.</Note></Ten>
    : <Ten key="inside" title="The best ten results of Deskly" own><Note>Our test gave the same: all {filter.own.back}, for a made-up shop with {count(filter.ownPieces)} of {count(large.pieces)} pieces.</Note></Ten>;
}

const OLD = "9.90 euros", NEW = "12.90 euros";
const Fast = ({ tag, price, fresh, children }: { tag: string; price: string; fresh?: boolean; children?: ReactNode }) => (
  <Paper tag={tag} title="Fast shipping" className="h-full">
    <p>Fast shipping costs <span key={price} className={fresh ? "sc-in inline-block" : "inline-block"}>{fresh ? <Mark>{price}</Mark> : price}</span>.</p>
    {children}
  </Paper>
);
const Numbers = ({ fresh }: { fresh?: boolean }) => <p key={String(fresh)} className={cn("t-small mt-[0.5em] font-mono text-muted-foreground", fresh && "sc-in")} style={fresh ? wait(400) : undefined}>{fresh ? "0.027 −0.114 …" : "0.031 −0.108 …"}</p>;
const LISTS = [["Shipping costs", true, true], ["Summer sale", false, true], ["Repairs abroad", true, false]] as const;

export function Fresh({ at }: { at: number }) {
  if (at === 5) return (
    <div className="mx-auto max-w-[40em]">
      <table className="w-full table-fixed border-collapse text-left">
        <thead><tr className="border-b-[1.5px] border-muted-foreground">{["Page", "Exists?", "In the index?", ""].map((h, i) => <th key={h} scope="col" className={cn("pr-[0.6em] pb-[0.4em] align-bottom font-semibold", i === 0 ? "w-[30%]" : i === 3 ? "w-[30%]" : "w-[20%]")}>{h || <span className="sr-only">What to do</span>}</th>)}</tr></thead>
        <tbody>{LISTS.map(([name, page, index], i) => (
          <tr key={name} className="sc-in border-b align-top" style={wait(i * 200)}>
            <th scope="row" className="h-[3.9em] py-[0.7em] pr-[0.6em] font-medium">{name}</th>
            <td className="py-[0.7em] pr-[0.6em]">{page ? "yes" : "no"}</td><td className="py-[0.7em] pr-[0.6em]">{index ? "yes" : "no"}</td>
            <td className="py-[0.7em]">{page && index ? <Say tone="ok" ms={650}>fine</Say> : <Say tone="bad" ms={650 + i * 200}>{index ? "delete the pieces" : "add the pieces"}</Say>}</td>
          </tr>
        ))}</tbody>
      </table>
      <Note className="mt-[1em]">We made this example up.</Note>
    </div>
  );
  const pair = "grid grid-cols-[1fr_auto_1fr] items-center gap-[0.9em] max-[899px]:gap-[0.35em]";
  if (at === 4) return (
    <div className="flex flex-col gap-[1em]">
      <div className={pair}>
        <div className="sc-in h-full rounded-lg border border-dashed border-control-border px-[0.95em] py-[0.75em] text-muted-foreground"><p className="t-small">The page</p><p className="font-semibold line-through">Summer sale</p><p>deleted</p></div>
        <Arrow />
        <div className="sc-in h-full" style={wait(300)}><Paper tag="The copy in the index" title="Summer sale" className="h-full border-bad"><Say tone="bad">delete it too</Say></Paper></div>
      </div>
      <Note>We made this page up.</Note>
    </div>
  );
  return (
    <div className="flex flex-col gap-[1em]">
      <div className={pair} {...now(at < 2)}>
        <div className={cn("h-full", at === 0 && "sc-in")}><Fast tag="The page" price={at ? NEW : OLD} fresh={at === 1} /></div>
        <Arrow />
        <div className={cn("h-full", at === 0 && "sc-in")} style={at ? undefined : wait(400)}><Fast tag="The copy in the index" price={at === 3 ? NEW : OLD} fresh={at === 3}><Numbers fresh={at === 3} /></Fast></div>
      </div>
      <div className="min-h-[8em] max-[899px]:min-h-0">
        {at === 2 ? <div className="flex flex-col gap-[0.6em]"><div className="sc-in"><Ask>How much is fast shipping?</Ask></div><div className="sc-in" style={wait(450)}><Reply tone="bad" className="ml-auto">It costs {OLD}.</Reply></div></div>
          : at === 0 ? <Note>We made up the numbers of the copy.</Note> : at === 1 ? <Note>We made up the new price.</Note> : null}
      </div>
    </div>
  );
}
