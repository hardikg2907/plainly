import type { CSSProperties } from "react";
import { RichText } from "@/components/rich-text";
import type { Panel } from "@/content/types";
import { LEG } from "../pipe";
import { NAMES } from "../pipe-layout";

/** What happens in each box, in time with the dot in the diagram. */
export default function Walk({ stops }: Extract<Panel, { p: "walk" }>) {
  return (
    <ol className="flex flex-col">
      {stops.map((s, i) => (
        <li key={s.at} className="sc-in grid grid-cols-[120px_1fr] gap-4 border-b py-2" style={{ "--d": `${200 + i * LEG}ms` } as CSSProperties}>
          <span className="pt-0.5 text-[15px] font-semibold">{NAMES[s.at]}</span>
          <span className="font-serif text-[17px] leading-snug"><RichText text={s.text} words={false} /></span>
        </li>
      ))}
    </ol>
  );
}
