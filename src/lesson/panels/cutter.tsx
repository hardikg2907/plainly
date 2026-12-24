import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Panel } from "@/content/types";
import { answered, type Cut, data, titleOf, wordsSent } from "@/lib/search";
import { Label, sections } from "./parts";

const PAGE = "refund-policy";
const CUTS: [Cut, string][] = [["tiny", "12 words"], ["section", "One section"], ["page", "Whole page"]];

export default function Cutter({ open }: Extract<Panel, { p: "cutter" }>) {
  const [cut, setCut] = useState<Cut>("section");
  if (!open) {
    return (
      <div className="flex flex-col gap-2">
        <Label>{titleOf[PAGE]}, not cut yet</Label>
        <div className="flex flex-col gap-2 rounded-[10px] border bg-card p-4 font-serif text-[15.5px] leading-snug">
          {sections(data.pages.find((p) => p.id === PAGE)!.body).map((s) => <p key={s.head}><b className="font-semibold">{s.head}.</b> {s.text}</p>)}
        </div>
      </div>
    );
  }
  const pieces = data.sets[cut].chunks.filter((c) => c.page === PAGE);
  const score = answered(cut);
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Way to cut the page" className="flex flex-wrap gap-2">
        {CUTS.map(([id, name]) => (
          <Button key={id} size="sm" variant={id === cut ? "default" : "outline"} aria-pressed={id === cut} onClick={() => setCut(id)}>{name}</Button>
        ))}
      </div>
      <ol aria-label={`${titleOf[PAGE]} in ${pieces.length} pieces`} className={cut === "tiny" ? "grid animate-fade grid-cols-2 gap-1.5 sm:grid-cols-3" : "flex animate-fade flex-col gap-1.5"}>
        {pieces.map((c) => (
          <li key={c.text} className="rounded-md border bg-card px-2.5 py-1.5 font-serif text-[13.5px] leading-snug">
            {c.head && cut === "section" ? <b className="font-semibold">{c.head}. </b> : null}{c.text}
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="grid grid-cols-2 gap-4 border-t pt-3">
        <p><span className="block font-serif text-[30px] leading-tight">{score.hits} of {score.n}</span><Label>questions had the answer in the top 3</Label></p>
        <p><span className="block font-serif text-[30px] leading-tight">{wordsSent(cut)}</span><Label>words sent to the model each time</Label></p>
      </div>
    </div>
  );
}
