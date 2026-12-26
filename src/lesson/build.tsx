import { useEffect, useRef } from "react";
import { usePython } from "@/drills/python";
import { type Gaps, saveGaps, useSelect } from "@/lib/store";
import { Parts } from "./build-parts";
import type { BuildProps } from "./build-place";
import { Whole } from "./build-whole";
import { fitting } from "./gaps";

/** The reader builds a part of the system. While it is not `active`, only Python starts, so that it is ready when the reader comes. */
export default function Build(props: BuildProps) {
  const { lesson, step, active } = props;
  const python = usePython(step.tests, { given: step.given, data: step.data });
  const saved = useSelect((p) => p.gaps[lesson]?.[step.id]);
  const moved = useRef(false);
  const alone = saved?.alone;
  // The button that changed the form is gone, so the new title takes the focus.
  useEffect(() => { if (moved.current && alone) document.getElementById("ask")?.focus({ preventScroll: true }); }, [alone]);
  if (!step.parts) return <Whole {...props} python={python} />;

  const parts = step.parts, gaps = fitting(parts, saved);
  const save = (next: Gaps) => { moved.current = true; saveGaps(lesson, step.id, next); };
  if (gaps.alone) return <Whole {...props} python={python} onParts={() => { const { alone: _, ...rest } = gaps; save(rest); }} />;
  return active ? <Parts {...props} parts={parts} python={python} gaps={gaps} save={save} moved={moved} /> : null;
}
