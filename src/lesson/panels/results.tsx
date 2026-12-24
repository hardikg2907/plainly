import type { Panel } from "@/content/types";
import { data, rank, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { METHOD } from "./parts";

export default function Results({ q, methods, k = 3, simple }: Extract<Panel, { p: "results" }>) {
  const { question, page } = data.questions[q]!;
  return (
    <div className="flex flex-col gap-3">
      <p className="font-serif text-[18px]">“{question}” <span className="font-sans text-[14px] text-muted-foreground">Right page: {titleOf[page]}</span></p>
      <div className={cn("grid gap-3", methods.length === 2 && "sm:grid-cols-2", methods.length > 2 && "sm:grid-cols-3")}>
        {methods.map((method) => {
          const hits = rank(method, q);
          const place = hits.findIndex((h) => h.page === page) + 1;
          const m = METHOD[method];
          return (
            <section key={method} className="animate-fade">
              <h3 className={cn("border-b-2 pb-1 font-semibold", m.head, m.text)}>{simple ? "Word search" : m.name}</h3>
              <ol>
                {hits.slice(0, k).map((h, i) => (
                  <li key={h.page} className={cn("flex items-baseline gap-2 border-b px-1.5 py-1.5 text-[14px]", h.page === page && "rounded-md bg-good-soft font-semibold")}>
                    <span className="w-3 text-muted-foreground">{i + 1}</span>
                    <span className="flex-1">{h.page === page ? <span className="text-good">✓ </span> : null}{titleOf[h.page]}{h.page === page ? <span className="sr-only"> (the right page)</span> : null}</span>
                    {simple ? null : <span className="tabular-nums">{h.score.toFixed(m.digits)}</span>}
                  </li>
                ))}
              </ol>
              {place === 0 || place > k ? (
                <p className="mt-1.5 text-[14px] text-bad">✕ Right page: {place ? `place ${place}` : "not found"}</p>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
