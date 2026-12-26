import { ClockIcon } from "lucide-react";
import { use } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { KINDS, drillOf } from "@/content/drills";
import type { Drill } from "@/content/types";
import { useWarmMoment } from "@/streak/use-moment";
import { type Kind, loadKind } from "@/drills/kinds";
import { SECTIONS, sectionOf } from "@/drills/logic";


export const prepare = async (id: string) => { const drill = drillOf(id); if (drill) await loadKind(drill.kind); };
function Kinds({ kind, drill }: { kind: Kind; drill: Drill }) {
  const View = use(loadKind(kind));
  return <View drill={drill} />;
}

export default function DrillView({ id }: { id: string }) {
  const drill = drillOf(id);
  useWarmMoment(drill !== undefined);
  if (!drill) return (
    <Page back={SECTIONS.practice} title="Drill not found" intro="There is no drill at this address.">
      <p><Link to="/practice" className="text-primary-ink underline underline-offset-4">See all drills</Link></p>
    </Page>
  );
  return (
    <Page wide back={SECTIONS[sectionOf(drill)]} title={drill.title} className="[&>div:last-child]:mt-5" stats={
      <p className="type-label flex flex-wrap items-center gap-x-5 text-muted-foreground"><span>{KINDS[drill.kind].name}</span><span className="flex items-center gap-1.5"><ClockIcon aria-hidden="true" className="size-4" />{drill.minutes} min</span></p>
    }>
      <Kinds key={drill.id} kind={drill.kind} drill={drill} />
    </Page>
  );
}
