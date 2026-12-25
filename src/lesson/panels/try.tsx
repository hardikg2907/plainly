import { Suspense, useState } from "react";
import type { Panel } from "@/content/types";
import { Choose } from "../load";
import { Say } from "../scenes/shapes";
import { QUESTIONS, PAGES } from "../space/space.data";
import { Measured } from "../space/space";
import { firstAndRight } from "../space/thoughts";

const OPTIONS = QUESTIONS.flatMap((q, i) => (q ? [{ value: String(i), text: q.text }] : []));
const nameOf = (id: string) => PAGES.find((p) => p.id === id)!.name;

/** The reader chooses a question. The answer stands over the picture, because the words of the thought do not change. */
export default function Try({ q: first }: Extract<Panel, { p: "try" }>) {
  const [q, setQ] = useState(first);
  const { first: closest, firstId, right, place } = QUESTIONS[q]!;
  return (
    <div className="lesson-try flex h-full flex-col text-base">
      <div className="flex flex-col gap-3 pt-4 pr-14 pl-4 min-[900px]:max-w-[42rem]">
        {/* It keeps its room while the control loads. */}
        <div className="min-h-11"><Suspense><Choose label="Choose a question" value={String(q)} options={OPTIONS} onChoose={(v) => setQ(Number(v))} /></Suspense></div>
        <p aria-live="polite" className="min-h-[3em] min-[900px]:min-h-0">
          Closest page: <b className="font-semibold">{closest}</b>.{" "}
          {firstId === right ? <Say tone="ok">It is the right one.</Say> : <Say tone="bad">The right page is “{nameOf(right)}”, at place {place}.</Say>}
        </p>
      </div>
      <Measured q={q} names={firstAndRight(q)} />
    </div>
  );
}
