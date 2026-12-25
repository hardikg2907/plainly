import type { Panel } from "@/content/types";
import { data, rank, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Ask, Note, Say } from "../scenes/shapes";
import { METHOD } from "./parts";
import { ResultList } from "./result-list";

export default function Results({ q, methods, k = 3, simple }: Extract<Panel, { p: "results" }>) {
  const { question, page } = data.questions[q]!;
  return (
    <div className="flex flex-col gap-[1.2em]">
      <div className="flex flex-wrap items-center gap-x-[1em] gap-y-[0.4em]"><Ask>{question}</Ask><Note>Right page: {titleOf[page]}</Note></div>
      <div className={cn("grid gap-[1.2em]", methods.length === 2 && "@lg:grid-cols-2", methods.length > 2 && "@lg:grid-cols-3")}>
        {methods.map((method) => {
          const hits = rank(method, q), place = hits.findIndex((h) => h.page === page) + 1;
          return (
            <section key={method}>
              <ResultList of={method} title={simple ? "Word search" : undefined} right={page} rows={hits.slice(0, k).map((h, i) => ({ page: h.page, name: titleOf[h.page]!, place: i + 1, end: simple ? undefined : h.score.toFixed(METHOD[method].digits) }))} />
              {place === 0 || place > k ? <p className="mt-[0.7em]"><Say tone="bad">Right page: {place ? `place ${place}` : "not found"}</Say></p> : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
