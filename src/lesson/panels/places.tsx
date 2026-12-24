import type { Panel } from "@/content/types";
import { data, placeOf, titleOf } from "@/lib/search";
import { Label, METHOD } from "./parts";

export default function Places({ method, qs }: Extract<Panel, { p: "places" }>) {
  return (
    <table className="w-full border-collapse text-left text-[14px]">
      <caption className="mb-1 text-left"><Label>{METHOD[method].name}: the place of the right page for each question</Label></caption>
      <thead>
        <tr className="border-b-2 border-foreground">
          <th scope="col" className="py-1 font-semibold">Question</th>
          <th scope="col" className="px-2 py-1 font-semibold">Right page</th>
          <th scope="col" className="py-1 text-right font-semibold">Place</th>
        </tr>
      </thead>
      <tbody>
        {qs.map((q) => {
          const place = placeOf(method, q);
          return (
            <tr key={q} className="border-b">
              <td className="py-2 font-serif text-[16px]">{data.questions[q]!.question}</td>
              <td className="px-2 text-muted-foreground">{titleOf[data.questions[q]!.page]!.replace("Error codes, ", "Codes: ")}</td>
              <td className="text-right font-serif text-[20px] tabular-nums">{place || "missing"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
