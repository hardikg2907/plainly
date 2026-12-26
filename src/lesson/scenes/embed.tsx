import { CpuIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { marked, sections } from "../panels/parts";
import { Drawn } from "../space/drawn";
import { MODELS, PAIRS } from "../space/drawings";
import { Space } from "../space/space";
import { ASKED, BODY, VECTOR } from "./embed.data";
import { Ask, nameOf, Note, Paper, wait } from "./shapes";

export { Space };
const LOST = "lost-deliveries", SIZE = "parcel-size";

const Page = ({ id, words = [], other }: { id: keyof typeof BODY; words?: string[]; other?: boolean }) => (
  // Both pages have the same height, so the question above them stands still.
  <Paper title={marked(nameOf(id), words, other ? "other" : "keyword")} tag="Help page" className="min-h-[13.5em]">
    <div className="mt-[0.4em] flex flex-col gap-[0.7em]">{sections(BODY[id]).map((s) => <p key={s.head}><b className="font-semibold">{marked(s.head, words, other ? "other" : "keyword")}.</b> {marked(s.text, words, other ? "other" : "keyword")}</p>)}</div>
  </Paper>
);
export function Words({ at }: { at: number }) {
  return (
    <div className="mx-auto flex max-w-[34em] flex-col gap-[1.4em]">
      <div data-flip="ask" className={cn("w-fit", at === 0 && "text-[1.2em]")}><Ask>{ASKED}</Ask></div>
      {at === 1 ? <div className="sc-in" style={wait(300)}><Page id={SIZE} words={["parcel"]} /></div> : null}
      {at >= 2 ? <div className="sc-in" style={wait(150)}><Page id={LOST} other words={at === 3 ? ["order", "courier", "couriers"] : []} /></div> : null}
    </div>
  );
}

const DOWN = "mx-auto h-[2.2em] short:h-[1.2em] max-[899px]:h-[1.2em] w-[1.5px] bg-muted-foreground";
export function Numbers({ at }: { at: number }) {
  return (
    <div className="mx-auto max-w-[34em]">
      <Paper tag="Help page" title={nameOf(LOST)}>{sections(BODY[LOST])[0]!.text}</Paper>
      <div aria-hidden="true" className={cn(DOWN, "sc-fade")} style={wait(200)} />
      <p className="sc-in mx-auto flex w-fit items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1em] py-[0.6em] text-[1.1em] font-semibold" style={wait(300)}><CpuIcon aria-hidden="true" className="size-[1.3em]" strokeWidth={1.8} />Embedding model</p>
      {/* Its room is there from the start, so the page and the model do not move. */}
      <div className={at ? undefined : "invisible"} key={at ? 1 : 0}>
        <div aria-hidden="true" className={cn(DOWN, "sc-fade")} />
        <p className="flex flex-wrap items-center justify-center gap-[0.4em] font-mono">
          {VECTOR.first.map((n, i) => <span key={i} className="sc-in rounded border bg-card px-[0.5em] py-[0.25em] text-[max(var(--smallest),0.9em)]" style={wait(150 + i * 110)}>{n.toFixed(3)}</span>)}
          <span className="sc-in font-sans" style={wait(750)}>… {VECTOR.size} {at === 2 ? "dimensions" : "numbers"}</span>
        </p>
        <Note className="mt-[1.4em] text-center max-[899px]:mt-[0.7em]" ms={750}>Real numbers from the model embeddinggemma.</Note>
      </div>
    </div>
  );
}

export const Pairs = ({ at }: { at: number }) => <Drawn drawing={PAIRS[at]!} label="Two texts that belong together, and one that does not, as points." />;

const Tag = ({ children, fresh }: { children: string; fresh: boolean }) => <span className={cn("rounded-md border px-2 py-0.5 text-[max(var(--smallest),0.9375rem)] font-medium whitespace-nowrap max-[599px]:px-1.5 max-[599px]:text-sm", fresh ? "border-primary-ink bg-primary-soft" : "bg-card")}>{children}</span>;
export function Models({ at }: { at: number }) {
  return (
    <Drawn drawing={MODELS[at]!} label="A map with six help pages and the parcel query." head={
      <p className="flex flex-wrap gap-2 max-[599px]:gap-1.5"><Tag fresh={at === 2}>{at === 2 ? "Pages: new model" : "Pages: old model"}</Tag><Tag fresh={at > 0}>{at ? "Query: new model" : "Query: old model"}</Tag></p>
    } />
  );
}
