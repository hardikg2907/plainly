import { StarIcon } from "lucide-react";
import type { Panel } from "@/content/types";
import type { Kind } from "@/lib/search";
import { cn } from "@/lib/utils";
import { METHOD } from "./parts";
import { RECALL } from "./recall.data";

const ROWS: [string, Kind | undefined][] = [["Plain questions", "plain"], ["Code questions", "code"], ["All questions", undefined]];

export default function Board({ methods }: Extract<Panel, { p: "board" }>) {
  return (
    <>
      <table className="w-full border-collapse text-left">
        <caption className="t-title text-left">Right page in the first three</caption>
        <thead>
          <tr>
            <td />
            {methods.map((m) => <th key={m} scope="col" className={cn("border-b-2 px-[0.6em] pb-[0.4em] font-semibold", METHOD[m].head, METHOD[m].text)}>{METHOD[m].name}</th>)}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([name, kind]) => {
            const cells = methods.map((m) => RECALL[m][kind ?? "all"]);
            const best = Math.max(...cells.map((c) => c.hits));
            return (
              <tr key={name} className={cn("border-b", !kind && "border-t-[1.5px] border-t-muted-foreground")}>
                <th scope="row" className="py-[0.9em] pr-2 font-medium">{name}</th>
                {cells.map((c, i) => (
                  <td key={methods[i]} className="px-[0.6em] py-[0.9em] whitespace-nowrap">
                    <span className={cn("text-[1.4em]", c.hits === best && "font-semibold")}>{c.hits}</span> <span className="text-muted-foreground">of {c.n}</span>
                    {c.hits === best ? <StarIcon role="img" aria-label="best" className="ml-[0.4em] inline size-[1em] fill-current align-[-0.1em]" /> : null}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="t-small mt-[0.9em] text-muted-foreground">A star marks the best in each row.</p>
    </>
  );
}
