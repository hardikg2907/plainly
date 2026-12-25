import { BrainIcon, CircleCheckIcon, type LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { type Progress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { finished, remembered } from "@/progress/logic";
import { useSeen, writeSeen } from "@/progress/seen";

function Stat({ icon: Icon, n, text, fresh }: { icon: LucideIcon; n: number; text: string; fresh: boolean }) {
  return (
    <p className="type-label flex items-center gap-2 whitespace-nowrap text-muted-foreground">
      <Icon aria-hidden="true" className="size-5 text-primary-ink" strokeWidth={1.9} />
      <span><b className={cn("inline-block text-[1.1875rem] leading-6 font-bold text-foreground", fresh && "animate-pop-in")}>{n}</b> {text}</span>
    </p>
  );
}

/** The two counts of the site. A number that grew since the last visit arrives with a short movement. */
export function Stats({ p }: { p: Progress }) {
  const { n, of } = finished(p), known = remembered(p);
  const seen = useSeen();
  useEffect(() => writeSeen({ finished: n, remembered: known }), [n, known]);
  return (
    <>
      <Stat icon={CircleCheckIcon} n={n} text={`of ${of} finished`} fresh={n > seen.finished} />
      <Stat icon={BrainIcon} n={known} text="remembered" fresh={known > seen.remembered} />
    </>
  );
}
