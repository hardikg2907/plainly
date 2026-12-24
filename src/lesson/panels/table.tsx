import type { Panel } from "@/content/types";
import { cn } from "@/lib/utils";

export default function Table({ title, head, rows, strong }: Extract<Panel, { p: "table" }>) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="mb-2 text-left text-[14px] text-muted-foreground">{title}</caption>
      <thead>
        <tr className="border-b-2 border-foreground">{head.map((h) => <th key={h} scope="col" className="py-1.5 pr-4 text-[14px] font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={row.join()} className="border-b align-top">
            {row.map((cell, k) => <td key={k} className={cn("py-2.5 pr-4 font-serif text-[17px] leading-snug", strong === i && "font-semibold")}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
