import type { Panel } from "@/content/types";
import { Label } from "./parts";

/** One piece of text by itself, as search sees it. */
export default function Piece({ label, text, note }: Extract<Panel, { p: "piece" }>) {
  return (
    <div className="flex flex-col gap-[0.8em]">
      <h3 className="t-title !mb-0">{label}</h3>
      <p className="w-fit max-w-[34em] rounded-lg border bg-card px-[1em] py-[0.8em] text-[1.3em] leading-snug whitespace-pre-line">{text}</p>
      {note ? <Label>{note}</Label> : null}
    </div>
  );
}
