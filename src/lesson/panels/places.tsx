import type { Panel } from "@/content/types";
import { titleOf } from "../titles.data";
import { METHOD } from "./parts";
import { RANKING } from "./ranking.data";

export default function Places({ method, qs }: Extract<Panel, { p: "places" }>) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="t-title text-left">{METHOD[method].name}: the place of the right page</caption>
      <thead>
        <tr className="border-b-[1.5px] border-muted-foreground">
          <th scope="col" className="pb-[0.4em] font-semibold">Question</th>
          <th scope="col" className="px-[0.6em] pb-[0.4em] font-semibold">Right page</th>
          <th scope="col" className="pb-[0.4em] text-right font-semibold">Place</th>
        </tr>
      </thead>
      <tbody>
        {qs.map((q) => {
          const { question, page, place } = RANKING[`${method} ${q}`]!;
          return (
            <tr key={q} className="border-b">
              <td className="py-[0.7em]">{question}</td>
              <td className="px-[0.6em] text-muted-foreground">{titleOf[page]!.replace("Error codes, ", "Codes: ")}</td>
              <td className="text-right text-[1.3em] font-semibold">{place || "missing"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
