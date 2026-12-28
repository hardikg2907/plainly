import { type FocusEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { Link } from "@/components/link";
import { play, SETTLE } from "@/components/move";
import { STILL } from "@/lib/media";
import { go } from "@/lib/router";
import { type Progress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { preload } from "@/routes";
import { Box, points, UNIT } from "./iso";
import { PICTURES } from "./pictures";
import { STAIRS } from "./stairs.data";

/** The height of one lesson, half the side of a step, and the places of the steps. */
const LESSON = 0.2, HALF = 1.75, STEP = 178, LEFT = 88, FLOOR = 372, WIDTH = LEFT * 2 + STEP * (STAIRS.length - 1);
/** How far the open step lifts. */
const LIFT = 10;
const layers = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => `M${points([[-HALF, HALF, (from + i) * LESSON], [HALF, HALF, (from + i) * LESSON], [HALF, -HALF, (from + i) * LESSON]]).replaceAll(" ", "L")}`).join("");
const Block = ({ from, to, look }: { from: number; to: number; look: "white" | "ready" | "plan" | "old" }) => (to > from ? <Box at={[-HALF, -HALF, from * LESSON]} size={[HALF * 2, HALF * 2, (to - from) * LESSON]} look={look} /> : null);

type Stair = (typeof STAIRS)[number];
const topOf = (s: Stair) => (s.below + s.lessons.length) * LESSON * UNIT;
const doneOf = (p: Progress, s: Stair) => (s.ready ? s.lessons.filter((l) => p.lessons[l.id]?.done).length : 0);
const say = (s: Stair, done: number) => (!s.ready ? `${s.lessons.length} planned` : done ? `${done} of ${s.lessons.length} finished` : `${s.lessons.length} lessons`);
/** Two short lines under a step. */
function split(title: string) {
  const words = title.replace(/ \(.*\)$/, "").replace(/^Building a/, "A").split(" ");
  if (words.join(" ").length < 16) return [words.join(" ")];
  let best = 1;
  const wide = (n: number) => Math.max(words.slice(0, n).join(" ").length, words.slice(n).join(" ").length);
  for (let n = 2; n < words.length; n++) if (wide(n) < wide(best)) best = n;
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

function Step({ s, i, on, done }: { s: Stair; i: number; on: boolean; done: number }) {
  const all = s.below + s.lessons.length, top = topOf(s), names = split(s.title);
  return (
    <g transform={`translate(${LEFT + i * STEP} ${FLOOR})`}>
    <a href={`/chapter/${s.id}`} data-step={i} className="stair" data-on={on || undefined} aria-label={`${s.title}, ${say(s, done)}`}>
      <rect className="stair-hit" x="-84" y={-top - 124} width="168" height={top + 240} rx="10" />
      <Block from={0} to={s.below} look="old" />
      <path className="layer layer-old" d={layers(0, s.below)} />
      <g className="stair-lift">
        <Block from={s.below} to={s.below + done} look="white" />
        <Block from={s.below + done} to={all} look={s.ready ? "ready" : "plan"} />
        <path className="layer" d={layers(s.below + 1, all)} />
        <g transform={`translate(0 ${-top})`} data-art="">{PICTURES[s.id]?.art}</g>
      </g>
      {names.map((t, k) => <text key={t} className="stair-name" fontSize={17} y={74 + k * 20}>{t}</text>)}
      <text className="stair-count" fontSize={15} y={75 + names.length * 20}><tspan data-yours="">{say(s, done)}</tspan></text>
    </a>
    </g>
  );
}

const place = (i: number) => [LEFT + i * STEP, FLOOR - topOf(STAIRS[i]!) - LIFT + 1.38 * UNIT] as const;
const START = place(0);

/** The whole course as stairs: each layer is one lesson. A ball goes up once, and it follows the reader as soon as they point at a step. */
export function Stairs({ p }: { p: Progress }) {
  const [now, setNow] = useState(0);
  const box = useRef<HTMLDivElement>(null), ball = useRef<SVGGElement>(null), at = useRef(0), turn = useRef(0);

  const show = async (i: number) => {
    const from = at.current, mine = ++turn.current;
    at.current = i;
    setNow(i);
    if (from !== i) await hop(ball.current, i);
    // The reader may be at another step by now.
    const art = box.current?.querySelector(`[data-step="${i}"] [data-art]`);
    if (mine === turn.current && art) play(art, PICTURES[STAIRS[i]!.id]?.moves ?? []);
  };

  const stop = useRef(() => {});
  useEffect(() => {
    if (matchMedia(STILL).matches || typeof IntersectionObserver !== "function") return;
    let seen = false, step = 0, timer = 0;
    const watch = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; }, { threshold: 0.4 });
    watch.observe(box.current!);
    const next = () => {
      timer = window.setTimeout(next, seen && !document.hidden ? 3600 : 400);
      if (!seen || document.hidden) return;
      // Once up the stairs and back to the start. Something that never stops would pull the eye from the text.
      if (step > STAIRS.length) return stop.current();
      void show(step++ % STAIRS.length);
    };
    stop.current = () => { clearTimeout(timer); watch.disconnect(); };
    timer = window.setTimeout(next, 700);
    return () => stop.current();
  }, []);

  const stepOf = (e: { target: EventTarget }) => { const step = (e.target as Element).closest<HTMLElement | SVGElement>("[data-step]"); return step ? Number(step.dataset.step) : null; };
  const point = (e: PointerEvent | FocusEvent) => {
    const i = stepOf(e);
    if (i === null) return;
    stop.current();
    preload(`/chapter/${STAIRS[i]!.id}`);
    if (i !== at.current) void show(i);
  };
  const open = STAIRS[now]!;
  return (
    <div
      ref={box} className="stairs" onPointerOver={(e) => e.pointerType === "mouse" && point(e)} onFocus={point}
      onClick={(e) => {
        const step = (e.target as Element).closest("a[data-step]");
        if (!step || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(`/chapter/${STAIRS[stepOf(e)!]!.id}`);
      }}
    >
      <svg viewBox={`0 -26 ${WIDTH} 518`} role="group" aria-label="The chapters of the course">
        {STAIRS.map((s, i) => <Step key={s.id} s={s} i={i} on={i === now} done={doneOf(p, s)} />)}
        <g ref={ball} className="ball" style={{ transform: `translate(${START[0]}px, ${START[1]}px)` }}><circle r="9" /></g>
      </svg>
      <div className="stairs-say">
        <p className="type-next !text-[1.75rem]">{open.title}</p>
        <p className="mt-1.5 leading-[1.42] text-pretty text-hero-muted">{open.lessons.map((l) => l.title).join(", ")}</p>
        <Link to={`/chapter/${open.id}`} className="field-link mt-2.5 inline-block">{open.ready ? "See the lessons" : "See what is planned"}</Link>
      </div>
      <ul className="stairs-list">
        {STAIRS.map((s, i) => (
          <li key={s.id}>
            <Link to={`/chapter/${s.id}`} data-step={i} className={cn("press flex min-h-11 items-baseline justify-between gap-4 rounded-lg px-3 py-2.5", i === now && "bg-white/14")}>
              <span className="font-semibold">{s.title}</span><span data-yours="" className="type-label shrink-0 text-hero-muted">{say(s, doneOf(p, s))}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A jump in an arc, from wherever the ball is now. */
async function hop(ball: SVGGElement | null, i: number) {
  if (!ball) return;
  const [x, y] = place(i), still = matchMedia(STILL).matches || !ball.animate;
  const from = still ? null : new DOMMatrix(getComputedStyle(ball).transform);
  ball.style.transform = `translate(${x}px, ${y}px)`;
  if (!from) return;
  ball.getAnimations().forEach((a) => a.cancel());
  const bend = 2 * (Math.min(from.f, y) - 64) - (from.f + y) / 2, N = 24;
  const way = Array.from({ length: N + 1 }, (_, k) => { const t = k / N; return { transform: `translate(${from.e + (x - from.e) * t}px, ${(1 - t) ** 2 * from.f + 2 * t * (1 - t) * bend + t * t * y}px)` }; });
  await ball.animate(way, { duration: 520, easing: "cubic-bezier(.35,.1,.65,.9)" }).finished.catch(() => {});
  ball.firstElementChild!.animate([{ transform: "scale(1.35, .62)" }, { transform: "none" }], { duration: 520, easing: SETTLE });
}
