import type { ReactNode } from "react";
import type { Project } from "@/content/types";
import { readExample } from "./read-example";

const Dots = <span aria-hidden="true" className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-current opacity-30" />)}</span>;

function Frame({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="min-w-0">
      {children}
      <figcaption className="mt-2.5 text-[14px] text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

/** The result of a take-home, drawn as a terminal, a report or a web page. */
export function Example({ project }: { project: Project }) {
  const ex = readExample(project.example);
  if (ex.kind === "terminal")
    return (
      <Frame caption="An example of the finished program.">
        <div className="overflow-hidden rounded-[10px] border bg-terminal text-terminal-foreground">
          <div className="flex h-9 items-center px-4">{Dots}</div>
          <div className="flex flex-col gap-5 px-4 pt-1 pb-5 font-mono text-[13px] leading-relaxed">
            {ex.runs.map((r) => (
              <div key={r.command}>
                <p className="pl-[2ch] -indent-[2ch] break-words"><span aria-hidden="true" className="opacity-60">$ </span>{r.command}</p>
                {r.output.map((o) => <p key={o} className={o.startsWith("Source:") ? "opacity-70" : "mt-2 font-semibold"}>{o}</p>)}
              </div>
            ))}
          </div>
        </div>
      </Frame>
    );
  if (ex.kind === "report")
    return (
      <Frame caption="The start of a report. The scores are real, from the search in the lessons: right page in the first three results. Plain and code are two kinds of question. The rest is yours to fill in.">
        <div className="rounded-[10px] border bg-card px-5 py-5 sm:px-6">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b-[1.5px] border-foreground text-[14px]">
              <tr>{ex.head.map((h, i) => <th key={h} scope="col" className={`pb-2 font-semibold first-letter:uppercase ${i ? "pl-3 text-right" : ""}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {ex.rows.map(([name, ...rest]) => (
                <tr key={name} className="border-b align-top">
                  <th scope="row" className="py-2.5 font-normal">{name}</th>
                  {rest.map((c, i) => <td key={i} className="py-2.5 pl-3 text-right whitespace-nowrap tabular-nums">{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-5 flex flex-col gap-3 font-serif text-[17px]">
            {ex.notes.map((n) => (
              <div key={n.name} className="flex items-end gap-2">
                <dt className="shrink-0 font-semibold">{n.name}</dt>
                <dd className="min-w-0 flex-1 border-b border-dashed border-muted-foreground"><span className="sr-only">For you to fill in</span></dd>
              </div>
            ))}
          </dl>
        </div>
      </Frame>
    );
  return (
    <Frame caption="A web app with your own link. These are ideas for the documents behind it.">
      <div className="overflow-hidden rounded-[10px] border bg-card">
        <div className="flex h-11 items-center gap-4 border-b bg-muted px-4">
          {Dots}
          <span aria-hidden="true" className="flex-1 truncate rounded-full bg-card px-3 py-0.5 text-[14px] text-muted-foreground">{project.id}.example</span>
        </div>
        <div className="px-5 py-5 sm:px-6">
          <p className="mb-1 font-semibold">{ex.title}</p>
          <ul>{ex.items.map((i) => <li key={i} className="border-b py-2.5 font-serif text-[17px] leading-snug last:border-0 last:pb-0">{i}</li>)}</ul>
        </div>
      </div>
    </Frame>
  );
}
