import type { ReactNode } from "react";

/** The size of one unit in the drawing. x goes to the lower right, y to the lower left, and z up. */
export const UNIT = 25.4;
type Point = readonly [x: number, y: number, z?: number];
const short = (n: number) => Math.round(n * 10) / 10;
export const flat = ([x, y, z = 0]: Point) => [short((x - y) * 0.866 * UNIT), short(((x + y) * 0.5 - z) * UNIT)] as const;
export const points = (list: Point[]) => list.map((p) => flat(p).join()).join(" ");

export type Look = "white" | "done" | "soft" | "ready" | "plan" | "old";
/** A box that stands on the floor. Its three visible sides are the top, the left and the right. */
export function Box({ at: [x, y, z = 0], size: [w, d, h], look = "white", n }: { at: Point; size: Point; look?: Look; n?: string }) {
  const top = z + h!, r = x + w, f = y + d;
  return (
    <g className={`iso iso-${look}`} data-n={n}>
      <polygon points={points([[x, y, top], [r, y, top], [r, f, top], [x, f, top]])} />
      <polygon points={points([[x, f, top], [r, f, top], [r, f, z], [x, f, z]])} />
      <polygon points={points([[r, y, top], [r, f, top], [r, f, z], [r, y, z]])} />
    </g>
  );
}

const SIDES = { left: "0.866 0.5 0 1", right: "0.866 -0.5 0 1", top: "0.866 0.5 -0.866 0.5" };
/** A flat drawing on one side of a box. Its corner is at `at`, and its own units are those of the screen: UNIT for each step. */
export const On = ({ side, at, n, children }: { side: keyof typeof SIDES; at: Point; n?: string; children: ReactNode }) => (
  <g transform={`matrix(${SIDES[side]} ${flat(at).join(" ")})`}><g data-n={n}>{children}</g></g>
);
