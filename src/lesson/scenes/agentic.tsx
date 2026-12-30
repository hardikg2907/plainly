import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { NORD, PAGES, RUNS, TABLE } from "./agentic.data";
import { Answer, Flow, Hits, Kinds, of, OFF, Page, Runs } from "./agentic-parts";
import { line } from "./call-line";
import { Counts, Small } from "./json-parts";
import { Message, Slot } from "./reply-parts";
import { now, wait } from "./shapes";
import { Chat, Count, MONO, NoAnswer, SignIcon, Stay } from "./tool-parts";

const { nord } = RUNS;
const ASKED = TABLE.agent.two.runs;
const RIGHT = [TABLE.fixed3.two.right, TABLE.fixed20.two.right, TABLE.given.two.right] as const;

/** An office chair. The marked part is the gas spring. */
const Chair = () => (
  <div className="relative mx-auto h-[13em] w-[17em]">
    <svg viewBox="0 0 170 130" role="img" aria-label="An office chair. The gas spring stands between the seat and the feet." className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M28 10c-3 14-1 30 4 44M44 8c-2 16 0 32 4 46M28 10c4-4 12-5 16-2" /><path d="M32 60h52c5 0 6-8 0-8H34c-5 0-6 8-2 8z" />
      <path d="M57 98l-28 14M57 98l28 14M57 98v14" /><circle cx="29" cy="117" r="4" /><circle cx="57" cy="117" r="4" /><circle cx="85" cy="117" r="4" />
      <g className="sc-fade" style={wait(300)}><path d="M57 63v16" strokeWidth="5" /><path d="M57 77v20" strokeWidth="11" /><path d="M66 82h34" /></g>
    </svg>
    <b className="sc-fade absolute top-[7.6em] left-[10.3em] font-semibold whitespace-nowrap" style={wait(400)}>gas spring</b>
  </div>
);

const STEPS = [[line({ tool: "search_help", input: nord.replies[0]!.calls[0]!.input as Record<string, string> }), "5 titles"], [line({ tool: "read_page", input: nord.replies[1]!.calls[0]!.input as Record<string, string> }), "“Nord office chair”"], ["the answer", ""]] as const;
const Mine = () => <Message>{nord.question}</Message>;

export function AgenticProblem({ at }: { at: number }) {
  if (at === 0) return <Stay tall="20em"><Chat name="Ben"><Mine /><NoAnswer /></Chat><Chair /></Stay>;
  if (at === 1) return (
    <Stay tall="20em">
      <Chat name="Ben"><Mine /><NoAnswer /></Chat>
      <ol className="grid w-full gap-[0.3em] text-left">{STEPS.map(([what, result], i) => <li key={what} className="t-small sc-in flex items-center gap-[0.5em]" style={wait(i * 250)}><Count n={i + 1} /><span className="min-w-0">{result ? <><code className={cn(MONO, "break-words")}>{what}</code> → {result}</> : what}</span></li>)}</ol>
      <div className="flex w-full flex-wrap gap-[0.5em]">{["step 3 of 10", "no equal call"].map((t, i) => <Slot key={t} ms={800 + i * 150} className="flex items-center gap-[0.4em]"><SignIcon sign="ok" />{t}</Slot>)}</div>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Chat name="Ben"><Mine /><Answer text={`${nord.replies[2]!.text.split(" or searching")[0]} ...`} label="our agent" marks={[{ find: "I recommend checking the product page", tone: "here" }]} /></Chat>
      <Page page={PAGES["spring-g-72"]} tag="never opened" marks={[{ find: "156 kg", tone: "here" }]} className="sc-in border-[1.5px] border-dashed border-foreground" />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em" className="!gap-[1.3em]">
      <Mine />
      <Flow parts={[{ text: "question" }, { text: "search", on: true }, { text: "prompt" }, { text: "model" }, { text: "answer" }]} />
      <Small>Each step runs once. The best 3 pages go into the prompt</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="20em">
      <Mine />
      <div className="relative mt-[0.8em] grid w-full gap-[0.4em] rounded-xl border-[1.5px] border-foreground px-[0.6em] pt-[0.9em] pb-[0.6em]">
        <b className="absolute -top-[0.75em] left-[0.8em] bg-background px-[0.4em] font-semibold">3 pages in the prompt</b>
        <Page page={PAGES["chair-nord"]} tag="1" marks={[{ find: "G-72", tone: "here" }]} />
        {["Opal office chair", "Sol office chair"].map((t, i) => <p key={t} className="t-small rounded-lg border bg-card px-[0.8em] py-[0.35em] text-left"><span className="text-muted-foreground">{i + 2}: </span><b className="font-semibold">{t}</b> ...</p>)}
      </div>
      <p className="t-small flex items-center gap-[0.4em]"><SignIcon sign="bad" />the kilos of a G-72 stand on none of them</p>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="20em">
      <Mine />
      <Hits title="our keyword search for this question" cut={3} list={[...["Nord office chair", "Opal office chair", "Sol office chair"].map((title, i) => ({ rank: i + 1, title })), { rank: NORD.rank, title: "Gas spring G-72", on: true }]} />
      <Page page={PAGES["spring-g-72"]} tag={`rank ${NORD.rank}`} marks={[{ find: "156 kg", tone: "here" }]} className="sc-in" />
    </Stay>
  );
  if (at === 6) return (
    <Stay tall="20em">
      <Mine />
      <Answer label="our model, after one fixed search" text={NORD.fixed3} marks={[{ find: "150 kilograms", tone: "bad" }]} />
      <Runs name={<><span>one fixed search, best 3 pages</span><span className="whitespace-nowrap">{RIGHT[0]} of {ASKED}</span></>} list={[...of(RIGHT[0], "right"), ...of(ASKED - RIGHT[0], "no")]} />
      <Kinds rows={[["right", "a right answer"], ["no", "not right"]]} />
      <Small>{ASKED} questions that need two pages. {OFF}</Small>
    </Stay>
  );
  if (at === 7) return (
    <Stay tall="20em" className="!gap-[0.35em]">
      <Counts title={`right answers, ${ASKED} questions that need two pages`} rows={[{ label: "with the best 3 pages", value: RIGHT[0], all: ASKED }, { label: "with the best 20 pages", value: RIGHT[1], all: ASKED, lit: true }, { label: "with only the two right pages", value: RIGHT[2], all: ASKED }]} />
      <Answer label="Ben’s answer with the best 20 pages" text={NORD.fixed20} marks={[{ find: "154 kg", tone: "bad" }]} />
      <Page page={PAGES["spring-g-14"]} tag="where 154 kg stands" marks={[{ find: "154 kg", tone: "here" }]} />
      <Small>{OFF}</Small>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <div className="relative w-full pr-[3em]">
        <Mine />
        <p className="t-small py-[0.2em] text-left font-semibold"><span aria-hidden="true">↓ </span>“Nord” stands in the question</p>
        <Page page={PAGES["chair-nord"]} tag="page 1" marks={[{ find: "G-72", tone: "here" }]} />
        <p className="t-small py-[0.2em] text-left font-semibold"><span aria-hidden="true">↓ </span>“G-72” stands on page 1, not in the question</p>
        <Page page={PAGES["spring-g-72"]} tag="page 2" />
        <span role="img" aria-label="There is no way from the question straight to page 2." className="absolute top-[0.9em] right-[0.9em] bottom-[2em] w-[1.6em] rounded-r-lg border-y-[1.5px] border-r-[1.5px] border-dashed border-foreground" />
        <span {...now(true)} className={cn("sc-stamp absolute top-1/2 right-[0.15em] grid size-[1.6em] place-items-center rounded-full bg-background text-bad")} style={wait(600)}><XIcon aria-hidden="true" strokeWidth={3} className="size-[1.4em]" /></span>
      </div>
    </Stay>
  );
}
