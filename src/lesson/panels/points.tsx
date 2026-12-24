import { cn } from "@/lib/utils";
import { Label } from "./parts";

const PAGES = [
  { name: "Page A", list1: "1st", list2: "missing", sum: "1/61", total: 1 / 61 },
  { name: "Page B", list1: "2nd", list2: "2nd", sum: "1/62 + 1/62", total: 2 / 62 },
];

/** The totals stay hidden until the reader has answered, because they are the answer. */
export default function Points({ answered }: { answered: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <Label>A made-up example. Each list gives a page 1 ÷ (60 + place) points.</Label>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-foreground text-[14px]">
            <td />
            <th scope="col" className="px-2 py-1 font-semibold text-meaning">Vector list</th>
            <th scope="col" className="px-2 py-1 font-semibold text-keyword-ink">Keyword list</th>
            <th scope="col" className="px-2 py-1 font-semibold">Points</th>
          </tr>
        </thead>
        <tbody className="font-serif text-[18px]">
          {PAGES.map((p) => (
            <tr key={p.name} className="border-b">
              <th scope="row" className="py-4 pr-2 font-sans text-[15px]">{p.name}</th>
              <td className="px-2">{p.list1}</td>
              <td className={cn("px-2", p.list2 === "missing" && "text-muted-foreground")}>{p.list2}</td>
              <td className="px-2">
                {p.sum}
                {answered ? <b className="block animate-fade text-[24px]">= {p.total.toFixed(4)}</b> : <span className="block text-[24px] text-muted-foreground">= ?</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
