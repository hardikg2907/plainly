import model from "@/data/model.json";
import { data, tokensPerPage } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Ask, Dots, Frame, Mark, Mini, nameOf, Note, Paper, wait } from "./shapes";

const SOURCE = `${model.runs} real answers from a small model, ${model.model}.`;
/** Puts the counted answers into the four piles that the pictures use. */
export function piles(counts: Record<string, number>) {
  const out = { "14": 0, "30": 0, other: 0, none: 0 };
  for (const [k, n] of Object.entries(counts)) out[k === "14 days" ? "14" : k === "30 days" ? "30" : k === "no number" ? "none" : "other"] += n;
  return out;
}
const PILES = [{ key: "14", label: "14 days", tone: "ok" as const }, { key: "30", label: "30 days", tone: "bad" as const }, { key: "other", label: "other time", tone: "bad" as const }, { key: "none", label: "no number" }];
const LUCK = [{ key: "14", label: "14 days, by luck", tone: "bad" as const }, ...PILES.slice(1)];

const RefundPage = ({ small }: { small?: boolean }) => (
  <Paper tag="Help page" title="Refund policy">{small ? "Opened headphones and earbuds: " : "Opened headphones and earbuds have a shorter window of "}<Mark>14 days</Mark>{small ? "." : ", because we cannot resell them."}</Paper>
);
const QUESTION = model.question;

export function Days({ at }: { at: number }) {
  const inPrompt = at >= 4;
  const page = at >= 1 ? <div data-flip="page" className={cn("sc-in sc-soft", at === 3 && "opacity-50")}><RefundPage /></div> : null;
  return (
    <div className="grid items-start gap-5 sm:grid-cols-2">
      <div className="flex flex-col gap-3">
        {inPrompt ? (
          <Frame name="Prompt" className="sc-fade min-h-[120px]">
            <div className="flex flex-col gap-3">{at >= 5 ? page : null}<div data-flip="ask" className="self-end"><Ask small>{QUESTION}</Ask></div></div>
          </Frame>
        ) : <div data-flip="ask"><Ask small={at > 0}>{QUESTION}</Ask></div>}
        {at < 5 ? page : null}
        {at === 3 ? <p className="sc-stamp w-fit rounded-md border-[1.5px] border-bad px-2 py-0.5 text-[15px] font-semibold text-bad">✕ never sent to the model</p> : null}
      </div>
      {at >= 2 ? (
        <div className={cn("sc-soft", (at === 4 || at === 5) && "opacity-40")}>
          <Dots per={4} piles={PILES} states={at < 6 ? [piles(model.none)] : [piles(model.none), piles(model.page)]} />
          <Note className="mt-3">{at < 6 ? at < 4 ? "Without the page. " : "Before, without the page. " : "With the page in the prompt. "}{SOURCE}</Note>
        </div>
      ) : null}
    </div>
  );
}

const LIMIT = 200_000, SCALE = 5000 * tokensPerPage * 1.08;
const round = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");
function Load({ pages, over, ms }: { pages: number; over?: boolean; ms?: number }) {
  return (
    <div className="sc-in" style={wait(ms ?? 0)}>
      <p className="mb-1 flex justify-between gap-3 text-[15px]"><span>{pages.toLocaleString("en-US")} {pages === 1 ? "page" : "pages"}</span><b className={cn("tabular-nums", over && "text-bad")}>{over ? "✕ " : ""}about {pages === 1 ? tokensPerPage : round(pages * tokensPerPage)} tokens</b></p>
      <span aria-hidden="true" className="block h-4 rounded-full bg-muted"><span className={cn("sc-bar block h-full min-w-[3px] rounded-full", over ? "bg-bad" : "bg-foreground")} style={{ width: `${(100 * pages * tokensPerPage) / SCALE}%`, ...wait((ms ?? 0) + 150) }} /></span>
    </div>
  );
}
export function Stack({ at }: { at: number }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-serif text-[21px]">earbuds</span><span aria-hidden="true">→</span>
        <span className="flex gap-1.5">{model.tokens.map((t, i) => <span key={t} className="sc-in rounded-md border-[1.5px] border-foreground bg-card px-2.5 py-0.5 font-mono text-[17px]" style={wait(250 + i * 200)}>{t.trim()}</span>)}</span>
        <Note ms={800}>{model.tokens.length} tokens for {model.model}</Note>
      </div>
      {at >= 1 ? (
        <div className="relative flex flex-col gap-4 pb-7">
          <Load pages={1} /><Load pages={data.pages.length} ms={300} />
          {at >= 3 ? <Load pages={5000} over /> : null}
          {at >= 2 ? (
            <div className="sc-fade absolute inset-y-0" style={{ left: `${(100 * LIMIT) / SCALE}%` }}>
              <span aria-hidden="true" className="absolute top-6 bottom-6 border-l-2 border-dashed border-foreground" />
              <span className="absolute bottom-0 -translate-x-1/2 text-[14px] whitespace-nowrap">example of a limit: {LIMIT.toLocaleString("en-US")} tokens</span>
            </div>
          ) : null}
        </div>
      ) : null}
      {at >= 1 ? <Note>We count about 1.35 tokens for each English word.</Note> : null}
    </div>
  );
}

const SHELF = ["shipping-costs", "refund-policy", "gift-cards", "warranty", "countries", "spare-parts"];
export function Find({ at }: { at: number }) {
  const sent = at === 0 ? null : at === 1 ? "refund-policy" : "warranty";
  return (
    <div className="grid items-start gap-5 sm:grid-cols-2">
      <div className="flex flex-col gap-3">
        <div data-flip="ask"><Ask small>{QUESTION}</Ask></div>
        <ul aria-label="Help pages" className="grid grid-cols-2 gap-2">
          {SHELF.map((id, i) => (
            <li key={id} className="min-h-[50px]">
              {id === sent ? <span className="block h-full rounded-[8px] border border-dashed" /> : <div data-flip={`p-${id}`} className="sc-in sc-soft" style={{ ...wait(at === 0 ? i * 70 : 0), opacity: at === 0 && id !== "refund-policy" ? 0.55 : undefined }}><Mini title={nameOf(id)} on={at === 0 && id === "refund-policy"} /></div>}
            </li>
          ))}
        </ul>
        <Note>{at === 0 ? "Six of the 40 pages. Search picks one." : at === 1 ? "The found page moves into the prompt." : "Now search picked the wrong page."}</Note>
      </div>
      {at === 0 ? null : (
        <div className="flex flex-col gap-3">
          <Frame name="Prompt" className="sc-fade">
            <div className="flex flex-col gap-2">
              {at === 3 ? <p className="sc-in rounded-[8px] border border-dashed border-foreground px-2.5 py-1 font-serif text-[14.5px] leading-snug">{model.rule.replace("'", "’")}</p> : null}
              <div className="flex items-center gap-3">
                <div key={sent} data-flip={`p-${sent}`} className="flex-1"><Mini title={nameOf(sent!)} on /></div>
                <Note>+ the question</Note>
              </div>
            </div>
          </Frame>
          {at >= 2 ? <><Dots per={5} piles={LUCK} states={at === 2 ? [piles(model.wrong)] : [piles(model.wrong), piles(model.wrongRule)]} /><Note>{SOURCE}</Note></> : null}
        </div>
      )}
    </div>
  );
}
export const promised = (counts: Record<string, number>) => model.runs - piles(counts).none;
