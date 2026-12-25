import type { Panel } from "@/content/types";
import { cn } from "@/lib/utils";

export default function Table({ title, head, rows, strong }: Extract<Panel, { p: "table" }>) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="t-title text-left">{title}</caption>
      <thead>
        <tr className="border-b-[1.5px] border-muted-foreground">{head.map((h) => <th key={h} scope="col" className="pr-4 pb-[0.4em] font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={row.join()} className="border-b align-top">
            {row.map((cell, k) => <td key={k} className={cn("py-[0.7em] pr-4", strong === i && "font-semibold")}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
