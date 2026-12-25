import { BrainIcon, CircleCheckIcon, type LucideIcon } from "lucide-react";
import { type CSSProperties, useEffect } from "react";
import { Explain, MEANS, Term } from "@/components/explain";
import { type Progress } from "@/lib/store";
import { doneLessons, finished, remembered } from "@/progress/logic";
import { freshLesson, useSeen, writeSeen } from "@/progress/seen";

const COUNT = "inline-block text-[1.1875rem] leading-6 font-bold text-foreground";

function Stat({ icon: Icon, n, of, name, old, wait }: { icon: LucideIcon; n: number; of?: string; name: "finished" | "remembered"; /** The number before a change that the reader did not see yet. */ old?: number; wait?: string }) {
  return (
    <Explain text={MEANS[name]} className="type-label flex min-h-8 items-center gap-2 whitespace-nowrap text-muted-foreground">
      <Icon aria-hidden="true" className="size-5 text-primary-ink" strokeWidth={1.9} />
      <span>{old === undefined ? <b className={COUNT}>{n}</b> : <b data-old={old} className={`${COUNT} new-count`} style={{ "--wait": wait } as CSSProperties}><span>{n}</span></b>} {of}<Term>{name}</Term></span>
    </Explain>
  );
}

/** The two counts of the site. A number that grew since the last visit takes the place of the old one in front of the reader. Only one of them moves. */
export function Stats({ p }: { p: Progress }) {
  const { n, of } = finished(p), known = remembered(p);
  const seen = useSeen();
  useEffect(() => writeSeen({ finished: n, remembered: known, lessons: doneLessons(p).map((l) => l.id) }), [n, known]);
  // After a lesson, its check mark comes first.
  const grew = n > seen.finished, wait = freshLesson(p, seen) ? undefined : "250ms";
  return (
    <>
      <Stat icon={CircleCheckIcon} n={n} of={`of ${of} `} name="finished" old={grew ? seen.finished : undefined} wait={wait} />
      <Stat icon={BrainIcon} n={known} name="remembered" old={!grew && known > seen.remembered ? seen.remembered : undefined} wait={wait} />
    </>
  );
}
