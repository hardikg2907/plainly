import type { ReactNode } from "react";
import { IN_OUT, type Move, OUT, SETTLE } from "@/components/move";
import { Box, flat, On } from "./iso";

/** What stands on the step of a chapter: its subject at work. The middle of the step is 0, 0. */
interface Picture { art: ReactNode; moves: Move[] }

const RISE = 20;
/** Pages in a row, a lens that goes along them, and the one page that it finds. */
const search: Picture = {
  art: (
    <>
      {[0, 1, 2, 3].map((i) => {
        const y = -1.35 + i * 0.7, found = i === 2;
        return (
          <g key={i} data-n={found ? "found" : `page${i}`}>
            <Box at={[-1.15, y, found ? RISE / 25.4 : 0]} size={[2.1, 0.14, 1.7]} look={found ? "white" : "soft"} />
            <On side="left" at={[-1.15, y + 0.14, (found ? RISE / 25.4 : 0) + 1.7]}><path className="ink-thin" d="M8 9h34M8 17h28M8 33h20" /><path className={found ? "ink-mark" : "ink-thin"} d="M8 25h36" /></On>
          </g>
        );
      })}
      <g data-n="lens"><circle className="lens" cx="25" cy="-34" r="14" /><path className="lens-hold" d="M35 -24l11 11" /></g>
    </>
  ),
  moves: [
    { n: "lens", k: [{ transform: "translate(6px,-34px)" }, { transform: "translate(-52px,8px)", offset: 0.5 }, { transform: "none" }], ms: 1500, ease: IN_OUT },
    { n: "found", k: [{ transform: `translateY(${RISE}px)` }, { transform: "none" }], ms: 900, at: 1250, ease: SETTLE },
  ],
};

const NODES = [[[5, 14], [5, 33], [5, 52]], [[32, 5], [32, 23], [32, 42], [32, 60]], [[60, 33]]] as const;
const links = (a: 0 | 1) => NODES[a].flatMap(([x, y]) => NODES[a + 1]!.map(([u, v]) => `M${x} ${y}L${u} ${v}`)).join("");
const edge = (list: [number, number, number][]) => `M${list.map((p) => flat(p).join(" ")).join("L")}`;
/** A model with open walls, and the signal that goes through its layers to one answer. */
const internals: Picture = {
  art: (
    <>
      <path className="glass" d={`${edge([[-1.3, -1.3, 0], [1.3, -1.3, 0], [1.3, 1.3, 0], [-1.3, 1.3, 0]])}Z`} />
      <path className="glass-edge" d={edge([[-1.3, 1.3, 0], [-1.3, -1.3, 0], [1.3, -1.3, 0]]) + edge([[-1.3, -1.3, 0], [-1.3, -1.3, 2.7]])} />
      <On side="left" at={[-1.3, 0, 2.68]}>
        <g data-n="in"><path className="wire" pathLength={1} d={links(0)} /></g>
        <g data-n="out"><path className="wire" pathLength={1} d={links(1)} /></g>
        {NODES.map((layer, i) => <g key={i} data-n={`layer${i}`}>{layer.map(([x, y]) => <circle key={y} className="node" cx={x} cy={y} r={i === 2 ? 9 : 5.4} />)}</g>)}
      </On>
      <path className="glass" d={`${edge([[-1.3, 1.3, 0], [1.3, 1.3, 0], [1.3, 1.3, 2.7], [-1.3, 1.3, 2.7]])}Z${edge([[1.3, 1.3, 0], [1.3, -1.3, 0], [1.3, -1.3, 2.7], [1.3, 1.3, 2.7]])}Z`} />
      <path className="glass-edge" d={`${edge([[-1.3, 1.3, 0], [1.3, 1.3, 0], [1.3, -1.3, 0], [1.3, -1.3, 2.7], [1.3, 1.3, 2.7], [-1.3, 1.3, 2.7]])}Z${edge([[1.3, 1.3, 0], [1.3, 1.3, 2.7]])}${edge([[-1.3, 1.3, 2.7], [-1.3, -1.3, 2.7], [1.3, -1.3, 2.7]])}`} />
    </>
  ),
  moves: [
    { n: "layer0", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 420, ease: SETTLE, from: "box" },
    { n: "in", k: [{ opacity: 0 }, { opacity: 1 }], ms: 320, at: 280 },
    { n: "layer1", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 480, at: 480, ease: SETTLE, from: "box" },
    { n: "out", k: [{ opacity: 0 }, { opacity: 1 }], ms: 320, at: 820 },
    { n: "layer2", k: [{ transform: "scale(0)" }, { transform: "none" }], ms: 700, at: 1040, ease: SETTLE, from: "box" },
  ],
};

const type = (n: string, at: number): Move => ({ n, k: [{ transform: "scaleX(0)" }, { transform: "none" }], ms: 300, at, ease: "linear", from: "0 50%" });
/** A prompt that is typed, and the JSON that comes back. */
const basics: Picture = {
  art: (
    <>
      <Box at={[-1.6, -0.9, 0]} size={[2.4, 0.2, 2.5]} />
      <On side="left" at={[-1.6, -0.7, 2.5]}>
        <path className="ink-mark" d="M8 12l6 5-6 5" />
        <path data-n="line0" className="ink-mark" d="M21 17h30" /><path data-n="line1" className="ink-thin" d="M9 31h44" /><path data-n="line2" className="ink-thin" d="M9 40h32" />
      </On>
      <g data-n="reply">
        <Box at={[-0.35, 0.75, 0]} size={[1.9, 0.2, 1.5]} />
        <On side="left" at={[-0.35, 0.95, 1.5]}><path className="ink-mark" d="M15 8c-6 0-3 9-8 11 5 2 2 11 8 11M33 8c6 0 3 9 8 11-5 2-2 11-8 11" /><path className="ink-thin" d="M20 15h8M20 23h8" /></On>
      </g>
    </>
  ),
  moves: [
    type("line0", 100), type("line1", 420), type("line2", 740),
    { n: "reply", k: [{ transform: "translate(-20px,-26px)", opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }], ms: 620, at: 1150 },
  ],
};

const ROWS = [["good", "M8 0l5 5 9-10"], ["good", "M8 0l5 5 9-10"], ["bad", "M9 -5l10 10M19 -5l-10 10"]] as const;
/** Three answers, and a mark for each one: right, right, wrong. */
const evals: Picture = {
  art: (
    <>
      <Box at={[-1.3, -0.1, 0]} size={[2.7, 0.22, 3]} />
      <Box at={[-0.45, -0.14, 2.85]} size={[1, 0.3, 0.34]} look="soft" />
      <On side="left" at={[-1.3, 0.12, 3]}>
        {ROWS.map(([look, d], i) => <g key={i} transform={`translate(0 ${20 + i * 20})`}><path className="ink-thin" d={`M30 0h${[27, 20, 25][i]}`} /><path data-n={`mark${i}`} pathLength={1} className={`ink-${look}`} d={d} /></g>)}
      </On>
    </>
  ),
  moves: [0, 1, 2].map((i) => ({ n: `mark${i}`, k: "draw", ms: 280, at: 150 + i * 430 })),
};

const TOOLS = [[-1.25, 0.95, "M6 7a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0M14 11l4 4"], [0.95, 0.95, "M5 6h14v10H5zM5 6l7 6 7-6"], [0.95, -1.25, "M5 6h14v12H5zM5 10h14M9 4v4M15 4v4"]] as const;
const RING = 1.28, ringAt = (k: number) => flat([RING * Math.cos(k * 2 * Math.PI), RING * Math.sin(k * 2 * Math.PI), 0.12]);
/** It starts between two tools, so it covers none of them. */
const TRIP = Array.from({ length: 25 }, (_, i) => ringAt(0.27 + i / 24)), START = TRIP[0]!;
/** One model in a loop. It goes from tool to tool: search, mail, calendar. */
const agents: Picture = {
  art: (
    <>
      <path className="loop" d={`M${TRIP.map((p) => p.join(" ")).join("L")}Z`} />
      <Box at={[-0.5, -0.5, 0.2]} size={[1, 1, 1]} />
      <On side="left" at={[-0.5, 0.5, 1.2]}><path className="ink-mark" d="M7 8l5 5-5 5M15 18h5" /></On>
      {TOOLS.map(([x, y, d], i) => <g key={d} data-n={`tool${i}`}><Box at={[x - 0.5, y - 0.45, 0]} size={[0.95, 0.95, 0.3]} look="soft" /><On side="top" at={[x - 0.5, y - 0.45, 0.3]}><path className="chalk" d={d} /></On></g>)}
      <circle data-n="walker" className="node" cx={START[0]} cy={START[1]} r="5.5" />
    </>
  ),
  moves: [
    { n: "walker", k: TRIP.map(([x, y]) => ({ transform: `translate(${x - START[0]}px,${y - START[1]}px)` })), ms: 2200, ease: "linear" },
    ...[[0, 90], [2, 1090], [1, 1690]].map(([i, at]) => ({ n: `tool${i}`, k: [{ transform: "none" }, { transform: "translateY(-13px)", offset: 0.35 }, { transform: "none" }], ms: 560, at })),
  ],
};

/** Servers with their lamps, and the screen that watches them. */
const run: Picture = {
  art: (
    <>
      {[-1.45, -0.45].map((x, r) => (
        <g key={x}>
          <Box at={[x, -1.2, 0]} size={[0.85, 1.1, 2.9]} look="soft" />
          <On side="left" at={[x, -0.1, 2.9]}>{[0, 1, 2, 3, 4].map((i) => <g key={i}><path className="chalk-thin" d={`M4 ${9 + i * 11}h8`} /><circle data-n={`lamp${(i * 2 + r * 3) % 5}`} className="lamp" cx="17" cy={9 + i * 11} r="2.2" /></g>)}</On>
        </g>
      ))}
      <Box at={[-0.95, 0.85, 0]} size={[2.5, 0.2, 1.75]} />
      <On side="left" at={[-0.95, 1.05, 1.75]}><path className="ink-thin" d="M7 36h50" /><path data-n="pulse" pathLength={1} className="ink-mark" d="M7 24h10l5-6 5 11 6-20 6 18 4-3h13" /></On>
    </>
  ),
  moves: [
    ...[0, 1, 2, 3, 4].map((i) => ({ n: `lamp${i}`, k: [{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], ms: 420, at: i * 130, times: 2 })),
    { n: "pulse", k: "draw", ms: 1300, at: 250, ease: "linear" },
  ],
};

const Small = ({ x, y, n, children }: { x: number; y: number; n: string; children: ReactNode }) => <g transform={`translate(${flat([x, y]).join(" ")}) scale(.5)`}><g data-n={n}>{children}</g></g>;
const WAY = [[0.95, 0.95], [-0.95, 0.95], [-0.95, -0.95], [0.95, -0.95]] as const;
const wayAt = WAY.map((p) => flat(p));
const pop = (n: string, at: number): Move => ({ n, k: [{ transform: "scale(.2)", opacity: 0 }, { transform: "none", opacity: 1 }], ms: 700, at, ease: SETTLE, from: "50% 90%" });
/** The pictures of the other chapters, joined into one app. */
const interview: Picture = {
  art: (
    <>
      <path data-n="way" pathLength={1} className="way" d={`M${wayAt.map((p) => p.join(" ")).join("L")}Z`} />
      <Small x={-0.95} y={-0.95} n="part1">{internals.art}</Small>
      <Small x={0.95} y={-0.95} n="part2">{evals.art}</Small>
      <Small x={-0.95} y={0.95} n="part0">{search.art}</Small>
      <Small x={0.95} y={0.95} n="part3">{basics.art}</Small>
    </>
  ),
  moves: [pop("part0", 0), pop("part1", 260), pop("part2", 520), pop("part3", 780), { n: "way", k: "draw", ms: 900, at: 900, ease: OUT }],
};

/** A chapter without a picture here gets the pages of the first one. A test asks for all of them. */
export const PICTURES: Record<string, Picture> = { search, internals, basics, evals, agents, run, interview };
