export interface Dot { id: string; x: number; y: number; text: string }
export interface Placed extends Dot { lx: number; ly: number; anchor: "start" | "middle" | "end"; box: [number, number, number, number] }

const overlap = (a: Placed["box"], b: Placed["box"]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** Free space between a label and the edge of the map. */
export const EDGE = 6;
/** Capitals and digits are wider than small letters. */
const widthOf = (text: string, size: number) => [...text].reduce((a, ch) => a + (/[A-Z0-9]/.test(ch) ? 0.66 : 0.54), 0) * size;

/** Puts each label at the first free place around its point. A label without a free place goes first in the next try. */
export function placeLabels(dots: Dot[], width: number, height: number, size: number): Placed[] {
  // The question's own label matters most. After it, long labels have the fewest places to go.
  let order = [...dots].sort((a, b) => Number(!b.id) - Number(!a.id) || b.text.length - a.text.length);
  let best = placeInOrder(order, width, height, size);
  for (let i = 0, now = best; i < 40 && now.failed.length; i++) {
    const { failed } = now;
    order = [...order.filter((d) => failed.includes(d.id)), ...order.filter((d) => !failed.includes(d.id))];
    now = placeInOrder(order, width, height, size);
    if (now.failed.length < best.failed.length) best = now;
  }
  return best.out;
}

/** Text width is estimated, on the generous side. */
function placeInOrder(dots: Dot[], width: number, height: number, size: number) {
  const taken: Placed["box"][] = dots.map((d) => [d.x - 7, d.y - 7, d.x + 7, d.y + 7]);
  const out: Placed[] = [], failed: string[] = [];
  for (const d of dots) {
    const w = widthOf(d.text, size), h = size + 2;
    let best: Placed | null = null;
    for (const gap of [9, 14, 20, 26, 32, 40, 48, 62]) {
      const right = d.x > width * 0.55 ? "end" : "start";
      const spots: [number, number, Placed["anchor"]][] = [
        [d.x + (right === "start" ? gap : -gap), d.y, right],
        [d.x + (right === "start" ? -gap : gap), d.y, right === "start" ? "end" : "start"],
        [d.x, d.y - gap - 5, "middle"], [d.x, d.y + gap + 5, "middle"],
        [d.x + gap, d.y - gap, "start"], [d.x - gap, d.y - gap, "end"],
        [d.x + gap, d.y + gap, "start"], [d.x - gap, d.y + gap, "end"],
      ];
      for (const [lx, ly, anchor] of spots) {
        const left = anchor === "start" ? lx : anchor === "end" ? lx - w : lx - w / 2;
        const box: Placed["box"] = [left, ly - h / 2, left + w, ly + h / 2];
        if (box[0] < EDGE || box[2] > width - EDGE || box[1] < 0 || box[3] > height || taken.some((t) => overlap(box, t))) continue;
        best = { ...d, lx, ly, anchor, box };
        break;
      }
      if (best) break;
    }
    if (!best) failed.push(d.id);
    best ??= { ...d, lx: d.x, ly: d.y - 12, anchor: "middle", box: [d.x, d.y - 12, d.x, d.y - 12] };
    taken.push(best.box);
    out.push(best);
  }
  return { out, failed };
}
