import { Suspense } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { KINDS, drillOf } from "@/content/drills";
import { lessonOf } from "@/content/lessons";
import { VIEWS } from "@/drills/kinds";
import { Prose } from "@/drills/parts";

export default function DrillView({ id }: { id: string }) {
  const drill = drillOf(id);
  if (!drill) return (
    <Page title="Drill not found" intro="There is no drill at this address.">
      <p><Link to="/drills" className="underline underline-offset-4">See all drills</Link></p>
    </Page>
  );
  const View = VIEWS[drill.kind];
  const lesson = lessonOf(drill.lesson);
  return (
    <Page wide title={drill.title} className="pb-12 min-[900px]:pt-8 [&>div:last-child]:gap-6" intro={
      <p className="font-sans text-[15px]">
        {KINDS[drill.kind].name}, about {drill.minutes} minutes{lesson ? <>. It uses the lesson <Link to={`/lesson/${lesson.id}`} className="underline underline-offset-4">{lesson.title}</Link></> : null}.
      </p>
    }>
      <Prose lines={drill.intro} />
      <Suspense fallback={<div className="min-h-80" aria-busy="true" />}>
        <View key={drill.id} drill={drill} />
      </Suspense>
    </Page>
  );
}
