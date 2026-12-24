import { Suspense } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { RichText } from "@/components/rich-text";
import { KINDS, NEEDS, drillOf } from "@/content/drills";
import { lessonOf } from "@/content/lessons";
import { VIEWS } from "@/drills/kinds";
import { Prose } from "@/drills/parts";
import { useSelect } from "@/lib/store";

export default function DrillView({ id }: { id: string }) {
  const drill = drillOf(id);
  const learned = useSelect((p) => Boolean(drill && p.lessons[drill.lesson]?.done));
  if (!drill) return (
    <Page title="Drill not found" intro="There is no drill at this address.">
      <p><Link to="/drills" className="underline underline-offset-4">See all drills</Link></p>
    </Page>
  );
  const View = VIEWS[drill.kind];
  const lesson = lessonOf(drill.lesson);
  return (
    <Page wide title={drill.title} className="pb-12 min-[900px]:pt-8 [&>div:last-child]:gap-6" intro={
      <p className="font-sans text-[15px]">{KINDS[drill.kind].name}, about {drill.minutes} minutes</p>
    }>
      <aside aria-label="Know this first" className="max-w-[65ch] border-l-[3px] pl-4">
        <p><b className="font-semibold">Know this first.</b> <RichText text={NEEDS[drill.id] ?? ""} /></p>
        {lesson ? (
          <p className="mt-1 text-[14px] text-muted-foreground">
            {learned ? "You learned it in " : "It comes from the lesson "}
            <Link to={`/lesson/${lesson.id}`} className="underline underline-offset-4 hover:text-foreground">{lesson.title}</Link>
            {learned ? "." : ". You have not done that lesson yet, and you can still try this drill."}
          </p>
        ) : null}
      </aside>
      <Prose lines={drill.intro} />
      <Suspense fallback={<div className="min-h-80" aria-busy="true" />}>
        <View key={drill.id} drill={drill} />
      </Suspense>
    </Page>
  );
}
