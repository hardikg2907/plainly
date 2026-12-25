import { type ReactNode, useEffect, useRef } from "react";
import type { Lesson, NodeId, Panel } from "@/content/types";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { showActive } from "./in-view";
import { allPipes, panelAt, pipeAt, pipeChanges } from "./logic";
import { PanelView } from "./panel-view";
import { PipeDiagram } from "./pipe";
import { now } from "./scenes/shapes";
import { Replay } from "./show";
import { Tour } from "./tour";

/** One moment of the lesson: a step, counted from 0, and its beat, or 1 after an answer. */
export interface Moment { step: number; at: number }

interface Props {
  lesson: Lesson;
  moment: Moment;
  /** The moment before it, so that only new parts move. */
  before?: Moment;
  replay: number;
  still: boolean;
  answered: boolean;
  onReplay?: () => void;
  onPick?: (page: string) => void;
}

export const usedBoxes = (lesson: Lesson): NodeId[] => [...new Set(allPipes(lesson).flatMap((p) => p.show))];
/** A note under a box of the main row needs room, also in the steps that have none. */
export const hasNotes = (lesson: Lesson) => allPipes(lesson).some((p) => Object.keys(p.notes ?? {}).some((n) => n !== "pages"));

/** Pictures that use the whole height, because their points need it. */
const fills = (p: Panel | undefined) => p !== undefined && (p.p === "map" || p.p === "try" || (p.p === "scene" && ["space", "pairs", "models"].includes(p.id)));
const questionIn = (lesson: Lesson, step: number) => { const s = lesson.steps[step]!; return s.kind !== "show" && s.panelAfter?.p === "map" ? s.panelAfter.q : undefined; };

/** The panel of a moment. The same scene goes on between steps. Any other panel starts fresh, so a slider never keeps the last step's value. */
export function Look({ lesson, moment: { step, at }, panel, answered, replay, still, onPick }: Omit<Props, "before" | "onReplay"> & { panel: Panel }) {
  return (
    <div key={panel.p === "scene" ? panel.id : `${step}-${panel.p}-${"at" in panel ? panel.at : ""}`} className="look-size">
      <PanelView panel={panel} answered={answered} replay={replay} still={still} target={questionIn(lesson, step)} onPick={onPick} />
      {lesson.steps[step]!.kind === "show" ? <p className="sr-only">{(lesson.steps[step] as Extract<Lesson["steps"][number], { kind: "show" }>).beats[at]!.pic}</p> : null}
    </div>
  );
}

export function Picture({ lesson, moment, before, replay, still, answered, onReplay, onPick }: Props) {
  const { step: index, at } = moment;
  const step = lesson.steps[index]!, show = step.kind === "show" ? step : null;
  const panel = panelAt(lesson, index, at);
  const pipe = show && pipeChanges(lesson, index, at) ? pipeAt(lesson, index, at) : undefined;
  const earlier = before && pipeAt(lesson, before.step, before.at);
  const root = useRef<HTMLDivElement>(null);
  const stacked = useMedia(STACKED);
  // The scene places its parts first, so this waits for the next frame.
  useEffect(() => {
    if (!stacked || !show) return;
    const frame = requestAnimationFrame(() => { if (root.current) showActive(root.current, still); });
    return () => cancelAnimationFrame(frame);
  }, [stacked, show, at, replay, still]);
  return (
    <div ref={root} data-moves className={cn("lesson-picture", fills(panel) ? "lesson-fill" : "lesson-middle", panel && panel.p !== "walk" && !show?.wide && "lesson-look-only")}>
      {onReplay ? <Replay className="absolute top-3 right-3 z-1" onClick={onReplay} /> : null}
      <div className="lesson-inner">
        {show?.wide && pipe ? <Tour key={replay} pipe={pipe} used={usedBoxes(lesson)} card={panel?.p === "stop" ? panel : undefined} />
          : pipe ? <div {...now(!panel || panel.p === "walk")} className="lesson-pipe"><PipeDiagram key={replay} pipe={pipe} seen={still ? pipe.show : (earlier?.show ?? [])} used={usedBoxes(lesson)} notes={hasNotes(lesson)} /></div> : null}
        {panel && !(show?.wide && pipe) ? <aside aria-label="A closer look" className={cn("look", !pipe && "!mt-0")}><Look lesson={lesson} moment={moment} panel={panel} answered={answered} replay={replay} still={still} onPick={onPick} /></aside> : null}
      </div>
    </div>
  );
}

/** The finished diagram of a lesson, without the marks of one step. With `draw` it draws itself once. */
export function Boxes({ lesson, draw }: { lesson: Lesson; draw?: boolean }) {
  const last = allPipes(lesson).at(-1);
  return last ? <PipeDiagram pipe={{ show: last.show }} draw={draw} /> : null;
}
/** The finished diagram with something under it, for the parts after the last step. */
export const WholePicture = ({ lesson, children }: { lesson: Lesson; children: ReactNode }) => (
  <div className="lesson-picture lesson-look-only lesson-middle">
    <div className="lesson-inner">
      <div className="lesson-pipe"><Boxes lesson={lesson} /></div>
      <div className="look"><div className="look-size">{children}</div></div>
    </div>
  </div>
);
