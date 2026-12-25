import type { CSSProperties } from "react";
import { RichText } from "@/components/rich-text";
import type { Panel } from "@/content/types";
import { ICONS, LEG } from "../pipe";
import { NAMES } from "../pipe-layout";

/** What happens in each box, in time with the dot in the diagram. */
export default function Walk({ stops }: Extract<Panel, { p: "walk" }>) {
  return (
    <ol>
      {stops.map((s, i) => {
        const Icon = ICONS[s.at];
        return (
          <li key={s.at} className="sc-in grid grid-cols-[1.3em_7.6em_1fr] items-start gap-x-[0.7em] border-b py-[0.75em] last:border-b-0 @max-lg:grid-cols-[1.3em_1fr]" style={{ "--d": `${200 + i * LEG}ms` } as CSSProperties}>
            <Icon aria-hidden="true" strokeWidth={1.8} className="mt-[0.1em] size-[1.2em] text-muted-foreground" />
            <span className="font-semibold">{NAMES[s.at]}</span>
            <span className="@max-lg:col-start-2"><RichText text={s.text} words={false} /></span>
          </li>
        );
      })}
    </ol>
  );
}
