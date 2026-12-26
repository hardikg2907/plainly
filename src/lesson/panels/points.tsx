import { cn } from "@/lib/utils";
import { Label } from "./parts";

const PAGES = [
  { name: "Page A", list1: "rank 1", list2: "missing", sum: `${(1 / 61).toFixed(5)} + 0`, total: 1 / 61 },
  { name: "Page B", list1: "rank 2", list2: "rank 2", sum: `${(1 / 62).toFixed(5)} + ${(1 / 62).toFixed(5)}`, total: 2 / 62 },
];

/** The scores stay hidden until the reader has answered, because they give the answer away. */
export default function Points({ answered }: { answered: boolean }) {
  return (
    <>
      <table className="w-full border-collapse text-left">
        <caption className="t-title text-left">Two pages, two lists</caption>
        <thead>
          <tr className="border-b-[1.5px] border-muted-foreground">
            <td />
            <th scope="col" className="px-[0.6em] pb-[0.4em] font-semibold text-meaning">Vector list</th>
            <th scope="col" className="px-[0.6em] pb-[0.4em] font-semibold text-keyword">Keyword list</th>
            <th scope="col" className="px-[0.6em] pb-[0.4em] font-semibold">RRF</th>
          </tr>
        </thead>
        <tbody>
          {PAGES.map((p) => (
            <tr key={p.name} className="border-b text-[1.1em]">
              <th scope="row" className="py-[1em] pr-2 font-semibold whitespace-nowrap">{p.name}</th>
              <td className="px-[0.6em]">{p.list1}</td>
              <td className={cn("px-[0.6em]", p.list2 === "missing" && "text-muted-foreground")}>{p.list2}</td>
              <td className="px-[0.6em]">
                {answered ? p.sum : null}
                {answered ? <b className="block animate-fade text-[1.3em] font-semibold">= {p.total.toFixed(5)}</b> : <span className="block text-[1.3em] text-muted-foreground">?</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Label className="mt-[1em]">We made these two pages up.</Label>
    </>
  );
}
