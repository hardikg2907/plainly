import model from "@/data/model.json";
import { data, tokensPerPage } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Ask, Bars, Dots, Frame, Mark, Mini, nameOf, Note, now, Paper, Say, Title, wait } from "./shapes";

const SOURCE = `${model.runs} real answers from a small model, ${model.model}.`;
/** Puts the counted answers into the four piles that the pictures use. */
export function piles(counts: Record<string, number>) {
  const out = { "14": 0, "30": 0, other: 0, none: 0 };
  for (const [k, n] of Object.entries(counts)) out[k === "14 days" ? "14" : k === "30 days" ? "30" : k === "no number" ? "none" : "other"] += n;
  return out;
}
const PILES = [{ key: "14", label: "14 days", tone: "ok" as const }, { key: "30", label: "30 days", tone: "bad" as const }, { key: "other", label: "other time", tone: "bad" as const }, { key: "none", label: "no time" }];
const LUCK = [{ key: "14", label: "14 days, by luck", tone: "bad" as const }, ...PILES.slice(1)];

const RefundPage = () => (
  <Paper tag="Help page" title="Refund policy">Opened headphones and earbuds have a shorter window of <Mark>14 days</Mark>, because we cannot resell them. All other opened items follow the normal 30 days.</Paper>
);
const QUESTION = model.question;

export function Days({ at }: { at: number }) {
  const page = at >= 1 ? <div data-flip="page" className="sc-in relative">
    <div {...now(at === 1 || at === 3)} className={cn("sc-soft", at === 3 && "opacity-50")}><RefundPage /></div>
    {at === 3 ? <p data-now className="sc-stamp t-small absolute -top-[1em] right-[0.7em] rounded-md border-[1.5px] border-bad bg-panel px-[0.7em] py-[0.15em]"><Say tone="bad">never sent to the model</Say></p> : null}
  </div> : null;
  return (
    <div className="grid items-start gap-[1.4em] @lg:grid-cols-2">
      <div className="flex flex-col gap-[0.9em]">
        <div {...now(at === 4 || at === 5)}><Frame id="prompt">
          <div className="flex flex-col gap-[0.7em]">{at >= 5 ? page : null}<div data-flip="ask"><Ask>{QUESTION}</Ask></div></div>
        </Frame></div>
        {at < 5 ? page : null}
      </div>
      {at >= 2 ? (
        <div {...now(at === 2 || at > 5)} className={cn("sc-soft", (at === 4 || at === 5) && "opacity-40")}>
          <Dots per={5} piles={PILES} states={at < 6 ? [piles(model.none)] : [piles(model.none), piles(model.page)]} />
          <Note className="mt-[1em]">{at < 6 ? at < 4 ? "Without the page. " : "Before, without the page. " : "With the page in the prompt. "}{SOURCE}</Note>
        </div>
      ) : null}
    </div>
  );
}

const LIMIT = 200_000, SCALE = 5000 * tokensPerPage;
const round = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");
const load = (pages: number, bad = false) => ({ label: `${pages.toLocaleString("en-US")} ${pages === 1 ? "page" : "pages"}`, value: (pages * tokensPerPage) / SCALE, text: pages === 1 ? String(tokensPerPage) : round(pages * tokensPerPage), tone: bad ? ("bad" as const) : ("ink" as const), id: `load-${pages}` });
export function Stack({ at }: { at: number }) {
  if (at === 0) return (
    <div>
      <Title>One word, {model.tokens.length} tokens</Title>
      <div className="flex flex-wrap items-center gap-x-[0.7em] gap-y-[0.6em] text-[1.6em] font-medium">
        <span>earbuds</span><span aria-hidden="true" className="text-muted-foreground">→</span>
        <span className="flex gap-[0.25em]">{model.tokens.map((t, i) => <span key={t} className="sc-in rounded-md border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.12em] font-mono text-[0.9em]" style={wait(250 + i * 200)}>{t.trim()}</span>)}</span>
      </div>
      <Note className="mt-[1.4em]" ms={800}>These are the tokens of {model.model}. Other models can cut the word in other places.</Note>
    </div>
  );
  return (
    <div>
      <Title>Tokens in one prompt</Title>
      <Bars label="6em" room="4.6em" thick="2.2em" gap="2.2em" rows={[load(1), load(data.pages.length), ...(at >= 3 ? [load(5000, true)] : [])]}>
        {at >= 2 ? (
          <div aria-hidden="true" className="sc-fade absolute -top-[0.6em] -bottom-[1em]" style={{ left: `calc(var(--label) + 1em + (100% - var(--label) - 1em - var(--room)) * ${LIMIT / SCALE})` }}>
            <span className="absolute inset-y-0 border-l-2 border-dashed border-foreground" />
            <span className="t-small absolute top-full mt-[0.4em] -translate-x-1/2 font-semibold whitespace-nowrap">limit {LIMIT.toLocaleString("en-US")}</span>
          </div>
        ) : null}
      </Bars>
      <Note className={at >= 2 ? "mt-[4.4em]" : "mt-[2.4em]"}>We count about 1.35 tokens for each English word.{at >= 2 ? " The limit is an example." : ""}</Note>
    </div>
  );
}

const SHELF = ["shipping-costs", "refund-policy", "gift-cards", "warranty", "countries", "spare-parts"];
/** The two columns are narrow, so a long title needs a second line. */
const WHOLE = "[&>p]:whitespace-normal";
export function Find({ at }: { at: number }) {
  const sent = at === 0 ? null : at === 1 ? "refund-policy" : "warranty";
  return (
    <div className="grid items-start gap-[1.4em] @lg:grid-cols-[4fr_5fr]">
      <div className="flex flex-col gap-[0.9em]">
        <div data-flip="ask"><Ask>{QUESTION}</Ask></div>
        <ul aria-label="Help pages" className="grid grid-cols-2 gap-[0.6em]">
          {SHELF.map((id, i) => (
            <li key={id} className="min-h-[3.4em]">
              {id === sent ? <span className="block h-full rounded-lg border border-dashed border-control-border" /> : <div data-flip={`p-${id}`} className="sc-in" style={wait(at === 0 ? i * 70 : 0)}><Mini title={nameOf(id)} on={at === 0 && id === "refund-policy"} className={WHOLE} /></div>}
            </li>
          ))}
        </ul>
        <div {...now(at === 1 || at === 2)}><Note>{at === 0 ? `Six of the ${data.pages.length} pages. Search picks one.` : at === 1 ? "The found page moves into the prompt." : "Now search picked the wrong page. It has no return time, so “no time” is the honest answer."}</Note></div>
      </div>
      {at === 0 ? null : (
        <div data-now className="flex flex-col gap-[0.8em] short:gap-[0.4em]">
          <Frame id="prompt" className="sc-fade">
            <div className="flex flex-col gap-[0.6em]">
              {at === 3 ? <p className="t-small sc-in rounded-lg border bg-card px-[0.7em] py-[0.45em]"><b className="font-semibold">Rule: </b>{model.rule.replace("'", "’")}</p> : null}
              <div className="flex items-center gap-[0.8em]">
                <div key={sent} data-flip={`p-${sent}`} className="flex-1"><Mini title={nameOf(sent!)} on className={WHOLE} /></div>
                <Note>+ the question</Note>
              </div>
            </div>
          </Frame>
          {at >= 2 ? <><Dots per={8} className="[--size:0.46em]" piles={LUCK} states={at === 2 ? [piles(model.wrong)] : [piles(model.wrong), piles(model.wrongRule)]} /><Note>{SOURCE}</Note></> : null}
        </div>
      )}
    </div>
  );
}
