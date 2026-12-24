import type { Panel } from "@/content/types";
import { data, titleOf } from "@/lib/search";
import { Label, marked } from "./parts";

export default function Pieces({ ids, cut, words }: Extract<Panel, { p: "pieces" }>) {
  return (
    <div className="flex flex-col gap-3">
      <Label>Neighbouring pieces of “{titleOf[data.sets[cut].chunks[ids[0]!]!.page]}”</Label>
      <ol className="grid gap-3 sm:grid-cols-2">
        {ids.map((id, i) => (
          <li key={id} className="rounded-[10px] border bg-card p-4">
            <Label>Piece {i + 1}</Label>
            <p className="mt-1 font-serif text-[18px] leading-relaxed">{marked(data.sets[cut].chunks[id]!.text, words)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
