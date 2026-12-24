import type { Panel } from "@/content/types";
import { type Kind, recall } from "@/lib/search";
import { cn } from "@/lib/utils";
import { METHOD } from "./parts";

const ROWS: [string, Kind | undefined][] = [["Plain questions", "plain"], ["Code questions", "code"], ["All questions", undefined]];

export default function Board({ methods }: Extract<Panel, { p: "board" }>) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="mb-2 text-left text-[14px] text-muted-foreground">How often the right page was in the top 3. A star marks the best in each row.</caption>
      <thead>
        <tr>
          <td />
          {methods.map((m) => <th key={m} scope="col" className={cn("border-b-2 px-2 py-1 text-[14px] font-semibold", METHOD[m].head, METHOD[m].text)}>{METHOD[m].name}</th>)}
        </tr>
      </thead>
      <tbody>
        {ROWS.map(([name, kind]) => {
          const cells = methods.map((m) => recall(m, kind));
          const best = Math.max(...cells.map((c) => c.hits));
          return (
            <tr key={name} className={cn("border-b", !kind && "border-t-2 border-t-foreground")}>
              <th scope="row" className="py-3 pr-2 text-[14px] font-medium">{name}</th>
              {cells.map((c, i) => (
                <td key={methods[i]} className={cn("px-2 py-3 font-serif text-[22px] whitespace-nowrap tabular-nums", c.hits === best && "font-semibold")}>
                  {c.hits} <span className="text-[15px] font-normal text-muted-foreground">of {c.n}</span>
                  {c.hits === best ? <span aria-label="best" className="text-[15px]"> ★</span> : null}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
