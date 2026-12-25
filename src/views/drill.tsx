import { ClockIcon } from "lucide-react";
import { Suspense } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { KINDS, drillOf } from "@/content/drills";
import { useWarmMoment } from "@/streak/use-moment";
import { VIEWS } from "@/drills/kinds";

const BACK = { to: "/practice", name: "Practice" };

export default function DrillView({ id }: { id: string }) {
  const drill = drillOf(id);
  useWarmMoment(drill !== undefined);
  if (!drill) return (
    <Page back={BACK} title="Drill not found" intro="There is no drill at this address.">
      <p><Link to="/practice" className="text-primary-ink underline underline-offset-4">See all drills</Link></p>
    </Page>
  );
  const View = VIEWS[drill.kind];
  return (
    <Page wide back={BACK} title={drill.title} className="[&>div:last-child]:mt-5" stats={
      <p className="type-label flex flex-wrap items-center gap-x-5 text-muted-foreground"><span>{KINDS[drill.kind].name}</span><span className="flex items-center gap-1.5"><ClockIcon aria-hidden="true" className="size-4" />{drill.minutes} min</span></p>
    }>
      <Suspense fallback={<div className="min-h-[40rem]" aria-busy="true" />}>
        <View key={drill.id} drill={drill} />
      </Suspense>
    </Page>
  );
}
