import { BrainIcon, CircleCheckIcon, type LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { Explain, MEANS, Term } from "@/components/explain";
import { type Progress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { finished, remembered } from "@/progress/logic";
import { useSeen, writeSeen } from "@/progress/seen";

function Stat({ icon: Icon, n, of, name, fresh }: { icon: LucideIcon; n: number; of?: string; name: "finished" | "remembered"; fresh: boolean }) {
  return (
    <Explain text={MEANS[name]} className="type-label flex min-h-8 items-center gap-2 whitespace-nowrap text-muted-foreground">
      <Icon aria-hidden="true" className="size-5 text-primary-ink" strokeWidth={1.9} />
      <span><b className={cn("inline-block text-[1.1875rem] leading-6 font-bold text-foreground", fresh && "animate-pop-in")}>{n}</b> {of}<Term>{name}</Term></span>
    </Explain>
  );
}

/** The two counts of the site. A number that grew since the last visit arrives with a short movement. */
export function Stats({ p }: { p: Progress }) {
  const { n, of } = finished(p), known = remembered(p);
  const seen = useSeen();
  useEffect(() => writeSeen({ finished: n, remembered: known }), [n, known]);
  return (
    <>
      <Stat icon={CircleCheckIcon} n={n} of={`of ${of} `} name="finished" fresh={n > seen.finished} />
      <Stat icon={BrainIcon} n={known} name="remembered" fresh={known > seen.remembered} />
    </>
  );
}
