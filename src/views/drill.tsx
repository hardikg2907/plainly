import { ClockIcon } from "lucide-react";
import { Suspense } from "react";
import { Figure } from "@/components/figures";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { RichText } from "@/components/rich-text";
import { KINDS, NEEDS, drillOf } from "@/content/drills";
import { lessonOf } from "@/content/lessons";
import { VIEWS } from "@/drills/kinds";
import { Prose } from "@/drills/parts";
import { useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";

/** These drills are narrow, so the idea to know first can stand at their right. Code and long lines need the whole width. */
const ASIDE = new Set(["numbers", "choose", "talk"]);

export default function DrillView({ id }: { id: string }) {
  const drill = drillOf(id);
  const learned = useSelect((p) => Boolean(drill && p.lessons[drill.lesson]?.done));
  if (!drill) return (
    <Page title="Drill not found" intro="There is no drill at this address.">
      <p><Link to="/practice" className="text-primary-ink underline underline-offset-4">See all drills</Link></p>
    </Page>
  );
  const View = VIEWS[drill.kind];
  const lesson = lessonOf(drill.lesson);
  return (
    <Page wide title={drill.title} className="[&>div:last-child]:mt-5 [&>div:last-child]:gap-6" intro={
      <p className="flex flex-wrap items-center gap-x-5 text-[1rem]"><span>{KINDS[drill.kind].name}</span><span className="flex items-center gap-1.5"><ClockIcon aria-hidden="true" className="size-4" />{drill.minutes} min</span></p>
    }>
      <div className={cn("grid items-start gap-6", ASIDE.has(drill.kind) && "min-[1044px]:grid-cols-[minmax(0,1fr)_19.75rem] min-[1044px]:gap-x-14")}>
        <aside aria-label="Know this first" className={cn("max-w-[65ch] rounded-[0.625rem] border bg-panel px-4 py-3.5", ASIDE.has(drill.kind) && "min-[1044px]:order-last")}>
          {ASIDE.has(drill.kind) ? <Figure lesson={drill.lesson} className="mb-3 max-[1043px]:hidden" /> : null}
          <p><b className="font-semibold">Know this first.</b> <RichText text={NEEDS[drill.id] ?? ""} /></p>
          {lesson ? (
            <p className="type-label mt-1.5 text-muted-foreground">
              {learned ? "You saw it in " : "It comes from the lesson "}
              <Link to={`/lesson/${lesson.id}`} className="font-medium text-primary-ink underline underline-offset-4">{lesson.title}</Link>
              {learned ? "." : ". You have not done that lesson yet, and you can still try this drill."}
            </p>
          ) : null}
        </aside>
        <div className="flex min-w-0 flex-col gap-6">
          <Prose lines={drill.intro} />
          <Suspense fallback={<div className="min-h-80" aria-busy="true" />}>
            <View key={drill.id} drill={drill} />
          </Suspense>
        </div>
      </div>
    </Page>
  );
}
