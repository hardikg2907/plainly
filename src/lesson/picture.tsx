import { type ReactNode, useEffect, useRef } from "react";
import type { Lesson, NodeId } from "@/content/types";
import { plain } from "@/lib/markup";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { showActive } from "./in-view";
import { allPipes, looksBack, panelAt, pipeAt } from "./logic";
import { PanelView } from "./panel-view";
import { PipeDiagram } from "./pipe";
import { now } from "./scenes/shapes";
import { Replay } from "./show";
import { KeptLines } from "./so-far";

/** One moment of the lesson: a step, counted from 0, and its beat, or 1 after an answer. */
export interface Moment { step: number; at: number }

interface Props {
  lesson: Lesson;
  moment: Moment;
  /** The moment before it, so that only new parts move. */
  before?: Moment;
  replay: number;
  still: boolean;
  /** The show step that plays again next to its question. */
  film: boolean;
  answered: boolean;
  onReplay?: () => void;
  onPick?: (page: string) => void;
  kept: string[];
}

export const LOOK_BACK = "The last picture, to look back at";

export const usedBoxes = (lesson: Lesson): NodeId[] => [...new Set(allPipes(lesson).flatMap((p) => p.show))];
/** A note under a box of the main row needs room, also in the steps that have none. */
export const hasNotes = (lesson: Lesson) => allPipes(lesson).some((p) => Object.keys(p.notes ?? {}).some((n) => n !== "pages"));

/** A lesson without the slim upper row has more room, so its picture starts lower. */
const oneRow = (lesson: Lesson) => !usedBoxes(lesson).includes("pages");

export function Picture({ lesson, moment, before, replay, still, film, answered, onReplay, onPick, kept }: Props) {
  const { step: index, at } = moment;
  const step = lesson.steps[index]!;
  const pipe = pipeAt(lesson, index, at);
  const earlier = before && pipeAt(lesson, before.step, before.at);
  const panel = panelAt(lesson, index, at);
  const old = looksBack(lesson, index, at);
  const show = step.kind === "show" ? step : null;
  const root = useRef<HTMLDivElement>(null);
  const stacked = useMedia(STACKED);
  // The scene places its parts first, so this waits for the next frame.
  useEffect(() => {
    if (!stacked || !show) return;
    const frame = requestAnimationFrame(() => { if (root.current) showActive(root.current, still); });
    return () => cancelAnimationFrame(frame);
  }, [stacked, show, at, replay, still]);
  return (
    <div ref={root} data-moves className={cn("lesson-picture", panel && panel.p !== "walk" && "lesson-look-only", oneRow(lesson) && "lesson-one-row")}>
      {onReplay ? <Replay className="absolute top-3 right-3 z-1" onClick={onReplay} /> : null}
      <div className="lesson-inner">
        {pipe ? <div {...now(!panel || panel.p === "walk")} className="lesson-pipe"><PipeDiagram key={replay} pipe={pipe} seen={still ? pipe.show : (earlier?.show ?? [])} used={usedBoxes(lesson)} notes={hasNotes(lesson)} /></div> : null}
        <aside aria-label={old ? LOOK_BACK : "A closer look"} className="look">
          {panel ? (
            <>
              {old ? <p className="look-label type-small text-muted-foreground">{LOOK_BACK}</p> : null}
              {film && show ? <Caption at={at} of={show.beats.length}>{plain(show.beats[at]!.say)}</Caption> : null}
              {/* The same scene goes on between steps. Any other panel starts fresh, so a slider never keeps the last step's value. */}
              <div key={panel.p === "scene" ? panel.id : `${index}-${panel.p}-${"at" in panel ? panel.at : ""}`} className={cn("look-size animate-fade", old && !answered && "look-back")}>
                <PanelView panel={panel} answered={answered} replay={replay} still={still} onPick={onPick} />
              </div>
              {show && !film ? <p className="sr-only">{show.beats[at]!.pic}</p> : null}
            </>
          ) : kept.length ? (
            <>
              <h3 className="type-section mb-4">What you know so far</h3>
              <KeptLines lines={kept} />
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

/** The words that belong to a picture that plays again. */
const Caption = ({ at, of, children }: { at: number; of: number; children: ReactNode }) => (
  <div className="lesson-caption mb-5 border-l-[0.1875rem] border-primary-ink pl-4">
    <p className="type-small text-muted-foreground">The picture again, {at + 1} of {of}</p>
    <p key={at} className="type-body animate-fade font-medium">{children}</p>
  </div>
);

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
