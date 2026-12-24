import type { Panel } from "@/content/types";
import { Label } from "./parts";

/** One piece of text by itself, as search sees it. */
export default function Piece({ label, text, note }: Extract<Panel, { p: "piece" }>) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <p className="w-fit max-w-[34em] rounded-[8px] border bg-card px-5 py-4 font-serif text-[21px] leading-snug whitespace-pre-line">{text}</p>
      {note ? <Label>{note}</Label> : null}
    </div>
  );
}
