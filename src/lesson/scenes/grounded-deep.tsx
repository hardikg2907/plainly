import { ArrowDownIcon, ArrowUpIcon, CheckIcon, EqualIcon, FileTextIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { ASKED, BY_QUESTION, CARD, COST, EVEN, MIDDLE, MODEL, MOVED, NO_PAGE, OURS, PAGES, PLACED, PRICE, QUOTES, REQUEST, RULE, STRICT, TOKENS, TRIES, WINDOW, WITH_PAGE } from "./grounded-deep.data";
import { BASE } from "./rag-base";
import { Ask, Bars, Mark, Note, now, Paper, range, Reply, Say, wait } from "./shapes";

const count = (n: number) => n.toLocaleString("en-US");
/** These pictures have few parts, so they are drawn larger beside the words. */
const WIDE = "min-[900px]:text-[1.2em]";
const COLUMN = cn("mx-auto flex max-w-[30em] flex-col gap-[1em] max-[899px]:gap-[0.55em]", WIDE);
/** A paper takes less room on a phone, where the words stand under the picture. */
const PAPER = "max-[899px]:py-[0.45em]";
const Caption = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("t-small mb-[0.25em] font-semibold text-muted-foreground", className)}>{children}</p>;
const Card = ({ title, children, className, ms }: { title: string; children: ReactNode; className?: string; ms?: number }) => (
  <div className={cn("rounded-lg border bg-card px-[0.95em] py-[0.55em] max-[899px]:py-[0.4em]", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <Caption>{title}</Caption>{children}
  </div>
);

const KEYBOARD = "I opened a keyboard. How many days do I have to return it?";
const NORMAL = "All other opened items follow the normal 30 days.";

const Study = ({ who, children }: { who: string; children: ReactNode }) => (
  <div className="sc-in rounded-lg border bg-card px-[0.95em] py-[0.75em]"><Caption>{who}</Caption><p>{children}</p></div>
);
export function Named({ at }: { at: number }) {
  if (at < 2) return (
    <div className={COLUMN}>
      <Ask>{KEYBOARD}</Ask>
      <div className="ml-auto flex w-fit flex-col items-end gap-[0.3em]">
        <Reply>“You have 14 days to return it.”</Reply>
        <p className="flex w-fit items-center gap-[0.4em] rounded-md border border-dashed border-control-border bg-card px-[0.7em] py-[0.25em] font-semibold"><FileTextIcon aria-hidden="true" className="size-[1.1em]" strokeWidth={1.8} />Refund policy</p>
      </div>
      {at === 1 ? (
        <div className="sc-in" style={wait(150)}>
          <Paper title="Refund policy" className={PAPER}>… <Mark>{NORMAL}</Mark></Paper>
          <Say tone="bad" ms={600} className="mt-[0.5em]">the page says 30 days, not 14</Say>
        </div>
      ) : null}
    </div>
  );
  if (at === 2) return <div className={COLUMN}><Study who="Gao and others, 2023">Even the best models often gave sources that did not fully back up their answers.</Study></div>;
  return (
    <div className={COLUMN}>
      <Card title="A page title" ms={at === 3 ? 0 : undefined}>
        <p className="font-semibold">Refund policy</p>
        <Say tone="ok" ms={at === 3 ? 300 : undefined} className="mt-[0.3em]">code sees that this page exists</Say>
        <p className="mt-[0.2em]"><Say tone="bad" ms={at === 3 ? 600 : undefined}>not what the answer took from it</Say></p>
      </Card>
      {at === 4 ? (
        <Card title="A quote" ms={0}>
          <p>“{NORMAL}”</p>
          <Say tone="ok" ms={300} className="mt-[0.3em]">code can look for it on the page</Say>
        </Card>
      ) : null}
    </div>
  );
}

const cost = (r: typeof OURS, price: number) => r.wrong * price + r.refused;
/** The share of a block that got a wrong answer. */
const Part = ({ share }: { share: number }) => <span aria-hidden="true" className="sc-rise absolute inset-x-0 bottom-0 flex items-center justify-center overflow-hidden border-t-[1.5px] border-bad bg-bad-soft text-bad" style={{ height: `${100 * share}%` }}>{share > 0.2 ? <XIcon className="size-[1.2em]" strokeWidth={3} /> : null}</span>;
/** The wrong answers and the wrong refusals of one rule, as long as their points. */
const Points = ({ rule, price, of }: { rule: typeof OURS; price: number; of: number }) => (
  <div aria-hidden="true" className="sc-bar flex h-[1.5em] overflow-hidden rounded-[0.25rem] border-[1.5px] border-muted-foreground" style={{ width: `${(100 * cost(rule, price)) / of}%` }}>
    <span className="border-r-[1.5px] border-bad bg-bad-soft" style={{ width: `${(100 * rule.wrong * price) / cost(rule, price)}%` }} />
    <span className="flex-1 bg-card" />
  </div>
);

/** Each number stands over its name, so the line is the calculation that the reader did. */
function Sum({ rule }: { rule: typeof OURS }) {
  const total = cost(rule, PRICE);
  const terms: [string, number][] = [["wrong", rule.wrong], ["price", PRICE], ["refused", rule.refused], ["price", 1], ["cost", total]];
  return (
    <p aria-label={`${count(rule.wrong)} × ${PRICE} + ${rule.refused} × 1 = ${count(total)}`} className="flex items-start justify-center gap-[0.55em] text-center text-[1.35em] max-[899px]:text-[1.1em]">
      {terms.map(([name, value], i) => (
        <span aria-hidden="true" key={i} className="contents">
          {i ? <span className="sc-fade mt-[0.1em] text-muted-foreground" style={wait(400)}>{["×", "+", "×", "="][i - 1]}</span> : null}
          <span className="flex flex-col items-center">
            <b className="sc-fade text-[1.3em] leading-tight font-semibold" style={wait(300 + i * 150)}>{count(value)}</b>
            <span className="t-small text-muted-foreground">{name}</span>
          </span>
        </span>
      ))}
    </p>
  );
}

/** The price of a wrong answer, from 1 to 5 points. */
const spot = (price: number) => `${(100 * (price - 1)) / (PRICE - 1)}%`;

export function Cost({ at }: { at: number }) {
  if (at < 2) return (
    <div className={COLUMN}>
      <p className="t-small text-muted-foreground">Both start: “{BASE}”</p>
      <Card title="Our instruction"><p>“{RULE.ours}”</p></Card>
      {at === 1 ? <Card title="The stricter instruction" ms={150}><p>“{RULE.strict}”</p></Card> : null}
    </div>
  );
  if (at === 2 || at === 3) return (
    <div className={COLUMN}>
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="pb-[0.6em] text-left font-semibold">{count(ASKED)} questions with each instruction</caption>
        <thead><tr className="border-b-[1.5px] border-muted-foreground align-bottom"><td className="w-[30%]" /><th scope="col" className="pr-[0.6em] pb-[0.4em] font-semibold">Wrong answers</th><th scope="col" className="pb-[0.4em] font-semibold">{at === 3 ? "Wrong refusals" : null}</th></tr></thead>
        <tbody>
          {([["Ours", OURS], ["Strict", STRICT]] as const).map(([name, r], i) => (
            <tr key={name} className="sc-in h-[3em] border-b" style={wait(200 + i * 300)}>
              <th scope="row" className="font-medium">{name}</th>
              <td className="text-[1.5em] font-semibold">{r.wrong}</td>
              <td className="text-[1.5em] font-semibold">{at === 3 ? <span className="sc-fade">{r.refused}</span> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  if (at === 4) return (
    <div className={COLUMN}>
      <p className="font-semibold">{count(ASKED)} questions, with our instruction</p>
      <div>
        <p className="flex flex-wrap items-baseline justify-between gap-x-[1em]"><span>{NO_PAGE}: no page</span><span>{count(WITH_PAGE)}: the page is there</span></p>
        <div aria-hidden="true" className="mt-[0.3em] flex h-[7em] gap-[0.3em] max-[899px]:h-[4.2em]">
          <span className="relative flex-[1] overflow-hidden rounded-[0.25rem] border-[1.5px] border-muted-foreground bg-card"><Part share={OURS.made / NO_PAGE} /></span>
          <span className="relative flex-[9] overflow-hidden rounded-[0.25rem] border-[1.5px] border-muted-foreground bg-card"><Part share={OURS.misread / WITH_PAGE} /></span>
        </div>
        <p className="mt-[0.3em] flex flex-wrap items-baseline justify-between gap-x-[1em] font-semibold text-bad"><span>{OURS.made} made up</span><span>{OURS.misread} wrong, with the page</span></p>
      </div>
      <p className="sc-fade text-center text-[1.35em] font-semibold max-[899px]:text-[1.1em]" style={wait(700)}>{OURS.made} + {OURS.misread} = {OURS.wrong} wrong answers</p>
    </div>
  );
  if (at === 7) return (
    <div className={COLUMN}>
      {([["Our instruction", OURS, COST.oursEven, COST.strictEven], ["Strict instruction", STRICT, COST.strictEven, COST.oursEven]] as const).map(([name, r, mine, other], i) => (
        <div key={name} className="sc-in" style={wait(i * 500)}>
          <p className="mb-[0.3em] font-semibold">{name}</p>
          <Points rule={r} price={1} of={Math.max(mine, other)} />
          <p className="mt-[0.35em] flex flex-wrap items-center gap-x-[0.9em]">
            <b className="text-[1.25em] font-semibold">{r.wrong} × 1 + {r.refused} × 1 = {mine}</b>
            {mine < other ? <Say tone="ok" ms={900}>cheaper</Say> : null}
          </p>
        </div>
      ))}
    </div>
  );
  if (at === 8) return (
    <div className={COLUMN}>
      <Caption className="!mb-0">Points that a wrong answer costs. A wrong refusal costs 1.</Caption>
      <div className="relative mx-[0.6em] mt-[3.4em] mb-[2.2em]">
        <div aria-hidden="true" className="sc-bar flex h-[1.2em] overflow-hidden rounded-[0.25rem] border-[1.5px] border-muted-foreground">
          <span className="bg-card" style={{ width: spot(EVEN) }} />
          <span className="flex-1 bg-foreground/35" />
        </div>
        <p className="sc-fade absolute bottom-full left-0 mb-[0.35em] max-w-[8em] font-semibold" style={wait(600)}>ours is cheaper</p>
        <p className="sc-fade absolute right-0 bottom-full mb-[0.35em] max-w-[10em] text-right font-semibold" style={wait(900)}>the strict one is cheaper</p>
        <span aria-hidden="true" className="sc-fade absolute -inset-y-[0.4em] w-[2.5px] bg-foreground" style={{ left: spot(EVEN), ...wait(400) }} />
        {[1, 2, 3, EVEN, PRICE].map((p) => <span key={p} className={cn("sc-fade absolute top-full mt-[0.45em] -translate-x-1/2", p === EVEN && "font-semibold")} style={{ left: spot(p), ...wait(500) }}>{p}</span>)}
      </div>
    </div>
  );
  const strict = at === 6;
  return (
    <div className={COLUMN}>
      <p className="font-semibold">{count(ASKED)} questions, with {strict ? "the strict" : "our"} instruction</p>
      <div>
        <Points key={at} rule={strict ? STRICT : OURS} price={PRICE} of={Math.max(COST.ours, COST.strict)} />
        <p className="mt-[0.3em] flex flex-wrap items-baseline justify-between gap-x-[1em]"><span className="font-semibold text-bad">wrong answers</span><span>wrong refusals</span></p>
      </div>
      <div key={`sum ${at}`} {...now(true)}><Sum rule={strict ? STRICT : OURS} /></div>
    </div>
  );
}

const CASH = "We do not pay refunds in cash.";
const BEFORE = ["We send the money to the card or account you paid with.", "Banks need 3 to 7 working days to show it."];
const bare = (s: string) => s.toLowerCase().replace(/\.$/, "");
const Code = ({ children }: { children: ReactNode }) => <span className="whitespace-pre-wrap">{children}</span>;

export function Lay({ at }: { at: number }) {
  if (at < 4) return (
    <div className={COLUMN}>
      <Paper title="Refund policy" className={PAPER}>
        … {at >= 2 ? <span className={cn("rounded-[0.1875rem] border-[1.5px] border-dashed px-[0.15em] font-semibold", at === 2 ? "sc-fade border-bad" : "border-good")}>We do not</span> : "We do not"}{" "}
        {at ? <Mark>pay refunds in cash.</Mark> : "pay refunds in cash."}
      </Paper>
      {at ? <Card title="The quote"><p>“{at === 3 ? CASH : "pay refunds in cash."}”</p></Card> : null}
      {at === 1 ? <Say key="ok" tone="ok" ms={500}>the check says: yes, it is on the page</Say> : null}
      {at === 2 ? <Say key="bad" tone="bad" ms={600}>the whole sentence says the opposite</Say> : null}
      {at === 3 ? <Say key="whole" tone="ok" ms={400}>a whole sentence of the page</Say> : null}
    </div>
  );
  if (at === 4) return (
    <div className={COLUMN}>
      <Paper title="Refund policy" className={PAPER}>… {CASH}</Paper>
      <Card title="The quote" ms={150}><p><Mark>“</Mark><Mark>w</Mark>e do not pay refunds in cash<Mark>”</Mark></p></Card>
      <Say tone="bad" ms={600}>the check says: no, not on the page</Say>
      <Note ms={900}>Marked: quote marks, a small w, and no dot.</Note>
    </div>
  );
  if (at === 5) return (
    <div className={COLUMN}>
      <div>
        <Caption>Of {QUOTES.n} quotes, found on a page</Caption>
        <Bars label="7.4em" room="2.4em" thick="1.8em" gap="0.8em" step={300} rows={[
          { id: "exact", label: "As written", value: QUOTES.exact / QUOTES.n, text: QUOTES.exact },
          { id: "bare", label: "No outer marks", value: QUOTES.unquoted / QUOTES.n, text: QUOTES.unquoted },
        ]} />
      </div>
    </div>
  );
  if (at === 6) {
    const steps: [string, string][] = [["as written", "“We do not  pay refunds in cash”"], ["small letters", "“we do not  pay refunds in cash”"], ["one kind of quote mark", "\"we do not  pay refunds in cash\""], ["single spaces", "\"we do not pay refunds in cash\""]];
    return (
      <div className={COLUMN}>
        <ol className="flex flex-col gap-[0.35em]">
          {steps.map(([name, text], i) => (
            <li key={name} className="sc-in rounded-lg border bg-card px-[0.7em] py-[0.25em]" style={wait(i * 200)}>
              <Caption className="!mb-0">{name}</Caption><Code>{text}</Code>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <div className={COLUMN}>
      <div>
        <Caption>The page, one sentence in a line</Caption>
        <ul className="flex flex-col gap-[0.35em]">
          {[...BEFORE, CASH].map((s, i) => (
            <li key={s} className={cn("sc-soft rounded-lg border bg-card px-[0.7em] py-[0.3em]", at === 8 && i === BEFORE.length && "border-[1.5px] border-good")}>{bare(s)}</li>
          ))}
        </ul>
      </div>
      {at === 8 ? (
        <>
          <div>
            <Caption>The quote</Caption>
            <p className="sc-drop rounded-lg border-[1.5px] border-good bg-good-soft px-[0.7em] py-[0.3em] font-semibold">{bare(CASH)}</p>
          </div>
          <Say tone="ok" ms={500}>a whole sentence: it passes</Say>
        </>
      ) : null}
    </div>
  );
}

/** One row of all pages in the prompt. The right one is taller and dark, and it travels when its place changes. */
function Row({ at, flip, ms = 0 }: { at: number; flip?: boolean; ms?: number }) {
  return (
    <div aria-hidden="true" className="flex h-[2.3em] items-end gap-[1.5px] max-[899px]:h-[1.7em]">
      {range(PAGES).map((i) => {
        const right = i === at - 1;
        return <i key={right ? "right" : i < at - 1 ? i : i - 1} data-flip={right && flip ? "sheet" : undefined}
          className={cn("block min-w-0 flex-1 rounded-[1.5px] border", right ? "h-full border-foreground bg-foreground" : "h-[70%] border-control-border bg-card", !flip && "sc-fade")} style={wait(ms)} />;
      })}
    </div>
  );
}
const PLACES = [["first", 1, "First"], ["middle", MIDDLE, "In the middle"], ["last", PAGES, "Last"]] as const;
/** One box for each try. A box without a result has a question mark. */
function Tries({ right, ms = 0 }: { right?: number; ms?: number }) {
  return (
    <span className="inline-flex gap-[0.25em]" role="img" aria-label={right === undefined ? "No result yet" : `${right} of ${TRIES} right`}>
      {range(TRIES).map((i) => {
        const ok = right !== undefined && i < right;
        return <i key={i} className={cn("sc-in grid size-[1.6em] place-items-center rounded-[0.25rem] border not-italic", right === undefined ? "border-control-border bg-card" : ok ? "border-good bg-good-soft text-good" : "border-bad bg-bad-soft text-bad")} style={wait(ms + i * 60)}>
          {right === undefined ? <span className="t-small">?</span> : ok ? <CheckIcon className="size-[1em]" strokeWidth={3} /> : <XIcon className="size-[1em]" strokeWidth={3} />}
        </i>;
      })}
    </span>
  );
}
const CardPage = () => <Paper title="Gift cards" className={PAPER}>Gift cards are sent by email and last <Mark>three years</Mark>.</Paper>;

export function Sheets({ at }: { at: number }) {
  if (at < 2) return (
    <div className={COLUMN}>
      {at === 1 ? <div className="sc-in">
        <p className="t-small mb-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.35em]">{BASE} {RULE.ours}</p>
        <p className="flex flex-wrap justify-between gap-x-[1em] font-medium"><span>All {PAGES} pages: about {count(TOKENS)} tokens</span><span className="text-muted-foreground">context window {count(WINDOW)}</span></p>
        <div aria-hidden="true" className="mt-[0.3em] h-[1.1em] overflow-hidden rounded-md border-[1.5px] border-muted-foreground bg-card"><span className="sc-bar block h-full bg-foreground/35" style={{ width: `${(100 * TOKENS) / WINDOW}%` }} /></div>
      </div> : null}
      {PLACES.map(([key, place, name], i) => (
        <div key={key} className="sc-in" style={wait(400 + i * 350)}><Caption>{name}</Caption><Row at={place} /></div>
      ))}
    </div>
  );
  if (at === 4) return (
    <div className={COLUMN}>
      <ul className="flex flex-col gap-[0.5em] max-[899px]:gap-[0.3em]">
        {PLACES.map(([key, , name], i) => (
          <li key={key} className="flex items-center justify-between gap-[1em]"><span className="font-medium">{name}</span><Tries right={CARD[key]} ms={i * 350} /></li>
        ))}
      </ul>
      <Row at={PAGES} flip />
      <div className="ml-auto"><Reply tone="bad">“{CARD.sample}”</Reply></div>
    </div>
  );
  return (
    <div className={COLUMN}>
      <Ask>{CARD.ask}</Ask>
      {at === 2 ? <div className="sc-in"><CardPage /></div> : null}
      <div><Caption>{at === 2 ? "All pages, the right one first" : "All pages, the right one last"}</Caption><Row at={at === 2 ? 1 : PAGES} flip /></div>
      {at === 3 ? (
        <ul className="flex flex-col gap-[0.5em]">
          <li className="flex items-center justify-between gap-[1em]"><span className="font-medium">First</span><Tries right={CARD.first} /></li>
          <li className="flex items-center justify-between gap-[1em]"><span className="font-medium">Last</span><Tries ms={600} /></li>
        </ul>
      ) : null}
    </div>
  );
}

const SIGN = {
  worse: { Icon: ArrowDownIcon, box: "border-bad bg-bad-soft text-bad" },
  better: { Icon: ArrowUpIcon, box: "border-good bg-good-soft text-good" },
  same: { Icon: EqualIcon, box: "border-control-border bg-card text-muted-foreground" },
};
const signOf = (now_: number, before: number) => (now_ < before ? "worse" : now_ > before ? "better" : "same");
const GRID = "grid grid-cols-15 gap-[0.2em]";

export function Tally({ at }: { at: number }) {
  if (at === 0) return (
    <div className={COLUMN}>
      <p className="font-semibold">Right answers of {TRIES}, for each of {BY_QUESTION.length} questions</p>
      {PLACES.map(([key, , name], i) => (
        <div key={key}>
          <Caption>{name}</Caption>
          <ul aria-label={`${name}: ${BY_QUESTION.map((q) => q[key]).join(", ")}`} className={GRID}>
            {BY_QUESTION.map((q, k) => <li key={k} className="sc-in grid h-[1.9em] place-items-center rounded-[0.25rem] border border-control-border bg-card font-semibold" style={wait(i * 250 + k * 30)}><span className="t-small">{q[key]}</span></li>)}
          </ul>
        </div>
      ))}
    </div>
  );
  if (at === 1) return (
    <div className={COLUMN}>
      <p className="font-semibold">Right answers of {PLACED.of}</p>
      <Bars label="7.4em" room="2.4em" thick="2.2em" gap="1em" step={350} rows={PLACES.map(([key, , name]) => ({ id: key, label: name, value: PLACED[key] / PLACED.of, text: PLACED[key] }))} />
      <Note ms={1100}>{BY_QUESTION.length} questions, {TRIES} answers each, from {MODEL}.</Note>
    </div>
  );
  if (at >= 2 && at <= 4) return (
    <div className={COLUMN}>
      {([["middle", "From first to the middle"], ["last", "From first to last"]] as const).slice(0, at === 4 ? 2 : 1).map(([key, title]) => (
        <div key={key}>
          <p className="mb-[0.3em] font-semibold">{title}</p>
          <ul aria-hidden="true" className={GRID}>
            {BY_QUESTION.map((q, k) => {
              const { Icon, box } = SIGN[signOf(q[key], q.first)];
              return <li key={k} className={cn("sc-in grid h-[1.9em] place-items-center rounded-[0.25rem] border", box)} style={wait(k * 30)}><Icon className="size-[0.9em] max-w-full" strokeWidth={3} /></li>;
            })}
          </ul>
          <p className="mt-[0.45em] flex flex-wrap gap-x-[1.2em]">
            {(["worse", "better", "same"] as const).map((s) => { const { Icon } = SIGN[s]; return <span key={s} className="flex items-center gap-[0.3em]"><Icon aria-hidden="true" className="size-[1em]" strokeWidth={3} />{MOVED[key][s]} {s}</span>; })}
          </p>
        </div>
      ))}
      {at === 3 ? <p className="sc-in font-semibold">Sign test: luck alone, about 1 time in 3.</p> : null}
    </div>
  );
  return (
    <div className={COLUMN}>
      <Card title="Liu and others, 2023" ms={at === 5 ? 0 : undefined}><p>Long prompts: lost in the middle</p></Card>
      <Card title="Chroma, 2025" ms={at === 5 ? 300 : undefined}><p>One simple task: no clear effect</p></Card>
      {at === 6 ? (
        <Card title="Your own test" ms={0} className="border-[1.5px] border-foreground">
          <p>The same questions, two orders of a short prompt</p>
          <div aria-hidden="true" className="mt-[0.5em] flex gap-[2em]">
            {[[true, false, false], [false, false, true]].map((pages, i) => (
              <span key={i} className="flex items-end gap-[0.25em]">{pages.map((right, k) => <i key={k} className={cn("block w-[1.5em] rounded-[2px] border", right ? "h-[2em] border-foreground bg-foreground" : "h-[1.5em] border-control-border bg-card")} />)}</span>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

/** The places of the boxes are free. Only their numbers are measured. */
function Checked({ marked }: { marked: boolean }) {
  const right = QUOTES.passed - QUOTES.passedWrong;
  return (
    <ul aria-hidden="true" className="grid grid-cols-10 gap-[0.25em] max-[899px]:grid-cols-20 max-[899px]:gap-[0.15em]">
      {range(QUOTES.n).map((i) => {
        const passed = i < QUOTES.passed, wrong = marked && passed && i >= right;
        return (
          <li key={i} className={cn("sc-soft grid h-[1.5em] place-items-center rounded-[0.2rem] border max-[899px]:h-[1.1em]", wrong ? "border-bad bg-bad text-background" : passed ? "border-muted-foreground bg-card" : "border-dashed border-control-border text-muted-foreground")}>
            {wrong ? <XIcon className="size-[0.9em] max-w-full" strokeWidth={3.5} /> : passed ? <CheckIcon className="size-[0.85em] max-w-full" strokeWidth={2.5} /> : <span className="block h-px w-1/2 bg-muted-foreground" />}
          </li>
        );
      })}
    </ul>
  );
}
const Legend = ({ sign, box, children }: { sign: ReactNode; box: string; children: ReactNode }) => (
  <li className="flex items-center gap-[0.45em]"><i aria-hidden="true" className={cn("grid size-[1.2em] place-items-center rounded-[0.2rem] border not-italic", box)}>{sign}</i>{children}</li>
);

export function Graded({ at }: { at: number }) {
  if (at < 2) return (
    <div className={COLUMN}>
      <p className="font-semibold">{QUOTES.n} quotes and their answers</p>
      <Checked marked={at === 1} />
      <ul className="flex flex-wrap gap-x-[1.2em] gap-y-[0.2em]">
        <Legend box="border-muted-foreground bg-card" sign={<CheckIcon className="size-[0.85em]" />}>{QUOTES.passed} quotes passed</Legend>
        {at ? <Legend box="border-bad bg-bad text-background" sign={<XIcon className="size-[0.85em]" strokeWidth={3} />}>{QUOTES.passedWrong} of them: wrong answer</Legend>
          : <Legend box="border-dashed border-control-border" sign={<span className="block h-px w-1/2 bg-muted-foreground" />}>{QUOTES.n - QUOTES.passed} rejected</Legend>}
      </ul>
      {at ? <Card title="One of these quotes" ms={500}><p>“{QUOTES.example.quote}”</p></Card> : null}
    </div>
  );
  if (at === 2 || at === 3) return (
    <div className={COLUMN}>
      <Ask>{QUOTES.example.ask}</Ask>
      <Card title="Quote"><p>“{QUOTES.example.quote}”</p><Say tone="ok" className="mt-[0.3em]">passed: it is on the page</Say></Card>
      <div className={cn("ml-auto", at === 2 && "sc-in")} style={wait(200)}><Reply tone="bad">“{QUOTES.example.answer}”</Reply></div>
      {at === 3 ? <p className="sc-in ml-auto"><Say tone="bad">the check never read this</Say></p> : null}
    </div>
  );
  return (
    <div className={COLUMN}>
      <Paper title="Instalment plans" className={PAPER}>
        <p className="mt-[0.2em] font-semibold"><Mark>{QUOTES.gluedHeading}</Mark></p>
        <p>{QUOTES.gluedExample.slice(QUOTES.gluedHeading.length + 1)}</p>
      </Paper>
      <Card title="The quote" ms={300}><p><Mark>{QUOTES.gluedHeading}</Mark> {QUOTES.gluedExample.slice(QUOTES.gluedHeading.length + 1)}</p></Card>
      <Say tone="bad" ms={800}>rejected: the page has no such sentence</Say>
    </div>
  );
}

/** A line of the request. The part that the thought is about is lit. */
const Json = ({ lit, children }: { lit: boolean; children: ReactNode }) => (
  <span {...now(lit)} className={cn("sc-soft block rounded-[0.25rem] border-l-[0.1875rem] pl-[0.6em]", lit ? "border-foreground bg-accent font-semibold" : "border-transparent")}>{children}</span>
);
const BLOCK = "t-small overflow-hidden rounded-lg border bg-card px-[0.6em] py-[0.5em] font-mono whitespace-pre-wrap break-words";
const json = (s: string) => JSON.stringify(s);

export function Request({ at }: { at: number }) {
  const stacked = useMedia(STACKED);
  if (at === 4) return (
    <div className={COLUMN}>
      <Caption className="!mb-0">The reply, only the part that your code reads</Caption>
      <pre className={BLOCK}>{`{\n  "message": {\n    "role": "assistant",`}<Json lit>{`    "content": ${json(REQUEST.reply)}`}</Json>{`  },\n  …\n}`}</pre>
      <Say tone="bad" ms={500}>the page says 30 days</Say>
    </div>
  );
  // The line breaks of the string are drawn as lines, so that the reader can read the prompt.
  // A phone has room for one long part, so the others stay closed until a thought speaks about them.
  const system = stacked && at !== 1 ? "…" : json(REQUEST.system).replaceAll("\\n\\n", "\n");
  return (
    <div className={COLUMN}>
      <Caption className="!mb-0">The request, sent to the model</Caption>
      {stacked && at === 1 ? <pre className={BLOCK}><Json lit>{`{"role": "system", "content":\n${system}}`}</Json></pre> : <pre className={BLOCK}>
        {`{\n  "model": ${json(REQUEST.model)},\n  "messages": [`}
        <Json lit={at === 1}>{`{"role": "system", "content":\n${system}},`}</Json>
        <Json lit={at === 2}>{`{"role": "user", "content":\n${stacked && at !== 2 ? "…" : json(REQUEST.user)}}`}</Json>
        {"  ],"}
        <Json lit={at === 3}>{`"options": {"temperature": 1, …}`}</Json>
        {"}"}
      </pre>}
    </div>
  );
}
