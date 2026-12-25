import type { Beat } from "@/sound/wood";
import { EMBER, EMBER_COLOUR, FIRE, FULL, SHOW } from "./shaders";
import { FLAME, isBig, lookOf } from "./looks";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => 1 - (1 - clamp(x)) ** 3;
const soft = (x: number) => x * x * (3 - 2 * x);
/** How far `t` is between `a` and `b`, from 0 to 1. */
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

const canvasOf = (width: number, height: number) => Object.assign(document.createElement("canvas"), { width, height });
function flatOf(canvas: HTMLCanvasElement, options?: CanvasRenderingContext2DSettings) {
  const c = canvas.getContext("2d", options);
  if (!c) throw new Error("This browser has no canvas.");
  return c;
}

/** The distance to the edge of the flame for each point, so that the shader can move, melt and light its shape. */
function distances(n: number) {
  const c = flatOf(canvasOf(n, n), { willReadFrequently: true });
  c.scale(n / 30, n / 30);
  c.translate(3, 3);
  c.fill(new Path2D(FLAME));
  const px = c.getImageData(0, 0, n, n).data, far = 1e9;
  // The squared distance along one line, from the lowest of the parabolas that stand on its points.
  const line = (f: number[]) => {
    const v = [0], z = [-far, far];
    let k = 0;
    for (let q = 1; q < n; q++) {
      let s: number;
      while ((s = (f[q]! + q * q - f[v[k]!]! - v[k]! ** 2) / (2 * q - 2 * v[k]!)) <= z[k]!) k--;
      v[++k] = q;
      z[k] = s;
      z[k + 1] = far;
    }
    k = 0;
    return f.map((_, q) => { while (z[k + 1]! < q) k++; return (q - v[k]!) ** 2 + f[v[k]!]!; });
  };
  const each = Array.from({ length: n }, (_, i) => i);
  const field = (inside: boolean) => {
    const columns = each.map((x) => line(each.map((y) => ((px[(y * n + x) * 4 + 3]! > 127) === inside ? 0 : far))));
    return each.map((y) => line(columns.map((col) => col[y]!)));
  };
  const to = field(true), out = field(false);
  return Uint8Array.from({ length: n * n }, (_, i) => { const y = Math.floor(i / n), x = i % n; return 255 * clamp(0.5 + ((Math.sqrt(out[y]![x]!) - Math.sqrt(to[y]![x]!)) * 30) / n / 20); });
}

type Value = number | number[];
interface Program { use: () => void; set: (values: Record<string, Value>) => void; id: WebGLProgram }
const MOST = 1400;

/** Everything on the graphics chip that does not depend on the size of the panel. */
function build() {
  const canvas = canvasOf(2, 2);
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, failIfMajorPerformanceCaveat: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const make = (vertex: string, fragment: string): Program => {
    const id = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(id, shader);
    }
    gl.bindAttribLocation(id, 0, "a");
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(`The fire did not compile. ${gl.getProgramInfoLog(id) ?? ""}`);
    const places: Record<string, WebGLUniformLocation | null> = {};
    return {
      id,
      use: () => gl.useProgram(id),
      set: (values) => {
        for (const [name, v] of Object.entries(values)) {
          const at = (places[name] ??= gl.getUniformLocation(id, name));
          if (typeof v === "number") gl.uniform1f(at, v);
          else if (v.length === 2) gl.uniform2fv(at, v);
          else if (v.length === 3) gl.uniform3fv(at, v);
          else gl.uniform4fv(at, v);
        }
      },
    };
  };
  const fire = make(FULL, FIRE), show = make(FULL, SHOW), dots = make(EMBER, EMBER_COLOUR);
  const buffer = (data: Float32Array, use: number) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  const corner = () => { gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  const quad = gl.createVertexArray(), many = gl.createVertexArray(), live = new Float32Array(MOST * 8);
  gl.bindVertexArray(quad);
  const corners = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  corner();
  gl.bindVertexArray(many);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  corner();
  const store = buffer(live, gl.DYNAMIC_DRAW);
  ["i", "j"].forEach((name, k) => {
    const at = gl.getAttribLocation(dots.id, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, k * 16);
    gl.vertexAttribDivisor(at, 1);
  });
  const texture = (unit: number, small: number) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const n = 128;
  texture(0, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, distances(n));
  const wide = Boolean(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"));
  const low = texture(1, gl.LINEAR_MIPMAP_LINEAR), frame = gl.createFramebuffer();
  texture(2, gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvasOf(1, 1));
  for (const p of [fire, show]) { p.use(); for (const [name, unit] of [["S", 0], ["A", 1], ["T", 2]] as const) gl.uniform1i(gl.getUniformLocation(p.id, name), unit); }

  const kit = {
    gl, canvas, fire, show, dots, quad, many, live, store, frame,
    size(w: number, h: number) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, low);
      gl.texImage2D(gl.TEXTURE_2D, 0, wide ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, wide ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, low, 0);
    },
    free: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
  // The first picture of each program is slow, so it happens here and not in front of the reader.
  kit.size(4, 4);
  gl.bindVertexArray(quad);
  for (const p of [fire, show]) { p.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, p === fire ? frame : null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  gl.bindVertexArray(many);
  dots.use();
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
  return kit;
}
type Kit = NonNullable<ReturnType<typeof build>>;

let ready: Kit | null = null;
/** Prepares the fire while the reader answers the last question. */
export const warm = () => { ready ??= build(); };
/** Gives the memory back when the reader left. The end screen takes the prepared fire right after its question closes, so this waits. */
export function cool() {
  const kit = ready;
  setTimeout(() => { if (kit && kit === ready) { ready = null; kit.free(); } }, 3000);
}

interface Bit { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; z: number; blue: number; drag: number; lift: number; hot: number; seed: number; pull: boolean }
interface Box { x: number; y: number; w: number; h: number }
interface Day extends Box { el: HTMLElement }

export interface Options {
  /** Days in a row, with today. */
  n: number;
  /** One picture of the end, without movement. */
  still: boolean;
  /** Something went wrong. The fire has already ended. */
  onFail: () => void;
  /** Each part of the story as it happens, for the sound. */
  onBeat?: (beat: Beat, n?: number) => void;
  /** No graphics chip: the same story on a plain canvas. */
  plain?: boolean;
}

/** Lights the fire in `stage`. The boxes in it give the places of the flame, the number, the words and the days. Call the result to end it. */
export function ignite(stage: HTMLElement, options: Options): () => void {
  const { n, still, onFail } = options, tell = (still ? null : options.onBeat) ?? (() => {}), look = lookOf(n), big = isBig(n), from = n > 1 ? String(n - 1) : "", k = look.k;
  const kit = options.plain ? null : ready ?? build();
  ready = null;
  const canvas = kit?.canvas ?? canvasOf(2, 2), gl = kit?.gl, flat = kit ? null : flatOf(canvas);
  const inner = stage.firstElementChild!, numberBox = stage.querySelector<HTMLElement>("[data-number]")!, css = getComputedStyle(numberBox);
  canvas.setAttribute("aria-hidden", "true");
  inner.prepend(canvas);

  // Always the same numbers, so that every run of a day looks as it was drawn.
  let seed = 7;
  const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + ((seed - 1) / 2147483646) * (a - b); };

  /* Places */
  let w = 0, h = 0, dpr = 1, scale = 0.8, cap = 2, lw = 0, lh = 0, bg = [0, 0, 0];
  let base = { x: 0, y: 0 }, heart = base, unit = 1, num: Box = { x: 0, y: 0, w: 1, h: 1 }, days: Day[] = [], words: Box[] = [], text = { w: 1, h: 1 }, ink: [number, number][] = [];
  const box = (el: Element): Box => { const s = canvas.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - s.left + b.width / 2, y: b.top - s.top + b.height / 2, w: b.width, h: b.height }; };
  const all = (what: string) => [...stage.querySelectorAll<HTMLElement>(what)];
  const sizeLow = () => { lw = Math.max(2, Math.round(w * scale)); lh = Math.max(2, Math.round(h * scale)); kit?.size(lw, lh); };
  const readColour = () => { bg = (getComputedStyle(stage).backgroundColor.match(/[\d.]+/g) ?? []).slice(0, 3).map((x) => Number(x) / 255); if (bg.length < 3) bg = [0.06, 0.09, 0.19]; };
  function measure() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, cap);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const f = box(all("[data-flame]")[0]!);
    unit = f.h / 24;
    base = { x: f.x, y: f.y + unit * 9 };
    heart = { x: f.x, y: f.y + f.h * 0.1 };
    num = box(numberBox);
    days = all("[data-day]").map((el) => ({ ...box(el), el }));
    words = all("[data-words]").map(box);
    if (!gl) return;
    sizeLow();
    // Both numbers in one picture: the old one in red, the new one in green.
    const room = 1.9, sharp = dpr * 2, size = parseFloat(css.fontSize) * sharp, c = flatOf(canvasOf(Math.round(num.h * room * 1.5 * sharp), Math.round(num.h * room * sharp)));
    const { width, height } = c.canvas;
    c.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
    c.textAlign = "center";
    c.letterSpacing = `${parseFloat(css.letterSpacing) * sharp || 0}px`;
    c.globalCompositeOperation = "lighter";
    for (const [colour, value] of [["#f00", from], ["#0f0", String(n)]] as const) { c.fillStyle = colour; c.fillText(value, width / 2, height / 2 + size * 0.355); }
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    text = { w: width / sharp, h: height / sharp };
    // Places on the old number, where its embers start.
    ink = [];
    const px = c.getImageData(0, 0, width, height).data, step = Math.max(2, Math.round(2.4 * sharp));
    for (let j = 0; j < height; j += step) for (let i = 0; i < width; i += step) if (px[(j * width + i) * 4]! > 128) ink.push([num.x + (i - width / 2) / sharp, num.y + (j - height / 2) / sharp]);
  }
  readColour();
  measure();

  /* The times of the story, in seconds */
  const slower = big ? 1.22 : 1, LIGHT = 0.98 * slower, BURN = LIGHT + 0.16, BURNT = BURN + 0.5 * slower, FALL = BURNT + 0.02, HIT = FALL + 0.2, CHAIN = HIT + 0.22, PACE = 0.11 * slower;
  const today = days.findIndex((d) => "today" in d.el.dataset), studied = days.flatMap((d, i) => ("on" in d.el.dataset ? [i] : [])), END = CHAIN + Math.max(2, today + 1) * PACE + 0.12;

  /* Embers */
  const bits: Bit[] = [];
  let most = MOST, born = 0;
  const add = (b: Partial<Bit> & Pick<Bit, "x" | "y" | "life" | "size">) => { if (bits.length < most) bits.push({ vx: 0, vy: 0, age: 0, z: 0, blue: 0, drag: 1.2, lift: 46, hot: 1, pull: false, seed: rnd(100), ...b }); };
  /** A few are close to the eye, large and not sharp. */
  const depth = (near = 0.12) => { const r = rnd(); return r < near ? { size: rnd(17, 9), z: 1 } : r < 0.4 ? { size: rnd(6, 3.4), z: rnd(0.55, 0.2) } : { size: rnd(3, 1.3), z: 0 }; };
  const blue = () => (look.blue && rnd() < 0.3 * look.blue ? rnd(1, 0.5) : 0);
  const burst = (count: number, x: number, y: number, speed: number, up = 0.65) => {
    for (let i = 0; i < count; i++) {
      const a = rnd(Math.PI * 2), v = speed * rnd(1.1, 0.12) ** 1.4;
      add({ x: x + rnd(10, -10), y: y + rnd(10, -10), vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * up * rnd(), life: rnd(3.4, 0.9), drag: rnd(2.4, 1.1), blue: blue(), ...depth() });
    }
  };
  const pointer = { x: -999, y: -999, vx: 0, vy: 0 };
  const onMove = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (pointer.x > -900) { pointer.vx += (x - pointer.x) * 5; pointer.vy += (y - pointer.y) * 5; }
    pointer.x = x;
    pointer.y = y;
  };
  const onLeave = () => { pointer.x = -999; };

  let time = 0, did = 0, pull = 0, warmth = -1;
  const once = (nth: number, when: number, f: () => void) => { if (did < nth && time >= when) { did = nth; f(); } };
  function step(dt: number) {
    if (!time) tell("draw", LIGHT);
    time += dt;
    // Sparks come in from the edges, faster and faster, and stop just before the fire.
    if (time < LIGHT - 0.22) {
      pull += dt * (n === 1 ? 45 : 95 * k) * (0.35 + (1.5 * time) / LIGHT);
      for (; pull > 1; pull--) {
        const a = rnd(Math.PI * 2), r = rnd(0.62, 0.34) * Math.max(w, h);
        add({ x: heart.x + Math.cos(a) * r, y: heart.y + Math.sin(a) * r * 0.8, vx: -Math.sin(a) * 120, vy: Math.cos(a) * 120, life: rnd(1.1, 0.75), pull: true, hot: 0.75, size: rnd(2.8, 1.1), blue: blue() });
      }
    }
    once(1, LIGHT, () => {
      tell("light");
      for (const b of bits) if (b.pull) b.age = b.life;
      burst(look.embers * 0.6, heart.x, heart.y, 420 + 300 * k);
      burst(look.embers * 0.25, heart.x, heart.y, 980 * k, 0.3);
    });
    if (ink.length && time > BURN && time < BURNT) {
      const gone = span(time, BURN, BURNT);
      for (let i = Math.min(ink.length, Math.ceil((260 * k * dt) / (BURNT - BURN))); i > 0; i--) {
        const [x, y] = ink[Math.floor(rnd(ink.length))]!;
        if (Math.abs((y - num.y) / num.h + 0.5 - gone) < 0.35) add({ x, y, vx: rnd(60, -60), vy: rnd(-30, -190), life: rnd(1.5, 0.5), size: rnd(2.9, 1.2) });
      }
    }
    once(2, HIT, () => {
      tell("land");
      for (let i = 0; i < 46 * k + 14; i++) {
        const side = rnd() < 0.5 ? -1 : 1;
        add({ x: num.x + side * rnd(num.h * 0.32), y: num.y + num.h * 0.36, vx: side * rnd(780, 160), vy: rnd(40, -330), life: rnd(1, 0.3), size: rnd(2.6, 1), drag: 2.6, lift: -520 });
      }
    });
    // A spark runs along the week and leaves a trail.
    if (time > CHAIN && time < CHAIN + today * PACE + 0.02) {
      const f = (time - CHAIN) / PACE, i = Math.min(Math.floor(f), days.length - 2), a = days[i]!, b = days[i + 1]!, x = a.x + (b.x - a.x) * (f - i), y = a.y - Math.abs(Math.sin(f * Math.PI)) * 7;
      add({ x, y, size: 15, z: 0.5, life: 0.12, lift: 0 });
      add({ x, y, size: 34, z: 1, life: 0.1, lift: 0 });
      for (let j = 0; j < 5; j++) add({ x, y, vx: rnd(-20, -190), vy: rnd(40, -110), life: rnd(0.7, 0.2), size: rnd(2.3, 1), lift: -120 });
    }
    studied.forEach((i, nth) => once(3 + nth, CHAIN + i * PACE, () => {
      const d = days[i]!, last = i === today;
      d.el.dataset.lit = "";
      tell(last ? "today" : "day", nth);
      add({ x: d.x, y: d.y, size: last ? 64 : 34, z: 1, life: last ? 0.8 : 0.45, lift: 0 });
      burst(last ? 34 + 16 * k : 9, d.x, d.y, last ? 330 : 130, 0.8);
    }));
    // The fire gives off embers as long as it burns.
    if (time > LIGHT + 0.2) {
      born += dt * (time < END + 1 ? 34 : 13) * k;
      for (; born > 1; born--) add({ x: base.x + rnd(5, -5) * unit, y: base.y - rnd(15, 3) * unit * (look.tall ?? 1), vx: rnd(40, -40), vy: rnd(-60, -210), life: rnd(4.2, 1.4), drag: 0.8, blue: blue(), ...depth(0.03) });
      if (look.floor && rnd() < dt * 30) add({ x: rnd(w), y: h + 4, vy: rnd(-90, -260), life: rnd(4, 1.6), drag: 0.7, ...depth() });
    }
    pointer.vx *= Math.exp(-dt * 5);
    pointer.vy *= Math.exp(-dt * 5);
    let keep = 0;
    for (const b of bits) {
      b.age += dt;
      if (b.age >= b.life || b.y < -40) continue;
      if (b.pull) {
        const dx = heart.x - b.x, dy = heart.y - b.y, r = Math.hypot(dx, dy) + 1, f = 900 + 2600 * (b.age / b.life) ** 2;
        b.vx += (dx / r) * f * dt;
        b.vy += (dy / r) * f * dt;
        if (r < unit * 5) b.age = b.life;
      } else {
        b.vx += (Math.sin(b.y * 0.011 + time * 1.3 + b.seed) + Math.sin(b.y * 0.027 - time * 2.1 + b.seed * 2)) * 78 * dt;
        b.vy += (Math.cos(b.x * 0.013 + time * 1.1 + b.seed) * 34 - b.lift * 1.7) * dt;
        const dx = b.x - pointer.x, dy = b.y - pointer.y, near = 1 - (dx * dx + dy * dy) / 26000;
        if (near > 0) { b.vx += (pointer.vx * 0.9 + dx * 3.2) * near * dt * 3; b.vy += (pointer.vy * 0.9 + dy * 3.2) * near * dt * 3; }
      }
      const slow = Math.exp(-dt * (b.pull ? 1.5 : b.drag));
      b.vx *= slow;
      b.vy *= slow;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      bits[keep++] = b;
    }
    bits.length = keep;
  }

  /* Pictures */
  function draw() {
    const late = time - LIGHT, after = time - HIT;
    if (kit) drawLight(kit, late, after);
    else if (flat) drawPlain(flat, late, after);
    const calm = late < 0 ? 0.3 * span(time, 0, LIGHT) : Math.sqrt(k) * (1 + 1.1 * Math.exp(-late * 3.2));
    // The landing shakes the panel a little.
    const push = after > 0 && after < 0.5 ? Math.exp(-after * 11) * (3.5 + 3 * k) : 0;
    stage.style.setProperty("--shake", push ? `translate(${(Math.sin(after * 71) * push * 0.5).toFixed(2)}px, ${(Math.cos(after * 63) * push).toFixed(2)}px)` : "none");
    const now = Math.round(clamp(calm * (0.55 + 0.2 * Math.sin(time * 7) * Math.sin(time * 3.1))) * 20) / 20;
    if (now !== warmth) stage.style.setProperty("--warm", String((warmth = now)));
  }
  function drawLight({ gl, fire, show, dots, quad, many, live, store, frame }: Kit, late: number, after: number) {
    const grow = late < 0 ? 0 : n === 1 ? ease(late / 0.9) * (1 - 0.18 * Math.exp(-late * 3) * Math.sin(late * 16)) : ease(0.3 + late / 0.24) * (1 + 0.5 * Math.exp(-late * 4.6) * Math.cos(late * 5));
    const outline = late < 0 ? soft(span(time, 0, LIGHT - 0.26)) * (1 + 0.5 * soft(span(time, LIGHT - 0.24, LIGHT))) : Math.exp(-late * 9) * 1.5;
    const light = late < 0 ? 0.5 * outline * (1 - 0.55 * soft(span(time, LIGHT - 0.24, LIGHT - 0.06))) : Math.sqrt(k) * (1 + 1.1 * Math.exp(-late * 3.2));
    const shared = { R: [w, h], B: [base.x, base.y], t: time + 20, U: unit, K: look.blue ?? 0 };
    gl.disable(gl.BLEND);
    gl.bindVertexArray(quad);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, lw, lh);
    fire.use();
    fire.set({
      ...shared, G: grow, W: look.wild, O: outline, Y: look.tall ?? 1, M: days.length ? (days.at(-1)!.x - days[0]!.x) / 2 / unit : 0,
      X: (look.sides ?? 0) * ease((late - 0.15) / 0.7), P: look.floor ? ease((late - 0.1) / 1.1) : 0, F: late > 0 ? 1 + 0.7 * Math.exp(-late * 4) : 1,
    });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE1);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    show.use();
    const reach = Math.hypot(Math.max(heart.x, w - heart.x), Math.max(heart.y, h - heart.y)) + 80, land = span(time, FALL, HIT);
    const rings = [0, 1, 2, 3].flatMap((i) => {
      const x = i < look.rings ? span(late, i * 0.17, i * 0.17 + 1.05 + i * 0.12) : 0;
      return [ease(x) * reach, 13 + 34 * x, x > 0 && x < 1 ? (1 - x) ** 1.15 * (i ? 0.7 : 1) * (n === 1 ? 0.55 : 1) : 0, i % 2 && look.blue ? 1 : 0];
    });
    show.set({
      ...shared, r: rings, C: [heart.x, heart.y], L: light, Z: late < 0 ? 0 : Math.exp(-late * 10) * Math.min(1, late * 40) * Math.min(1.15, 0.45 + 0.5 * k),
      J: land < 1 ? 1 + 1.5 * (1 - land ** 2.4) : 1 - 0.05 * Math.exp(-after * 14) * Math.cos(after * 30), H: after < 0 ? 1 : Math.exp(-Math.max(0, after - 0.12) * (big ? 1.25 : 1.6)),
      Q: clamp(land * 2.5), E: span(time, BURN, BURNT), N: [num.x, num.y, text.w, text.h], bg,
    });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    bits.forEach((b, i) => {
      const x = b.age / b.life, flicker = 0.78 + 0.3 * Math.sin(time * 19 + b.seed * 9);
      // Embers get dim behind the small words, so the words stay easy to read.
      const dim = words.some((o) => Math.abs(b.x - o.x) < o.w / 2 + b.size && Math.abs(b.y - o.y) < o.h / 2 + b.size) ? 0.22 : 1;
      live.set([b.x, b.y, b.vx, b.vy, b.size, clamp(dim * Math.min(1, b.age * 14) * (1 - x) ** (b.z > 0.9 ? 1.6 : 0.8) * b.hot * flicker), b.z, b.blue], i * 8);
    });
    dots.use();
    dots.set({ R: [w, h] });
    gl.bindVertexArray(many);
    gl.bindBuffer(gl.ARRAY_BUFFER, store);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, live, 0, bits.length * 8);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bits.length);
  }
  function drawPlain(c: CanvasRenderingContext2D, late: number, after: number) {
    const shape = new Path2D(FLAME);
    const glow = (x: number, y: number, r: number, a: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgb(255 150 50 / ${a})`);
      g.addColorStop(1, "rgb(255 90 20 / 0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    const flame = (size: number, sway: number, paint: () => void) => {
      c.save();
      c.translate(base.x, base.y);
      c.scale(unit * size, unit * size * (1 + 0.05 * Math.sin(time * 9 + sway)));
      c.transform(1, 0, Math.sin(time * 5 + sway) * 0.06, 1, 0, 0);
      c.translate(-12, -21);
      paint();
      c.restore();
    };
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.fillStyle = `rgb(${bg.map((x) => x * 255).join()})`;
    c.fillRect(0, 0, w, h);
    if (late < 0) flame(1, 0, () => { c.strokeStyle = `rgb(255 170 80 / ${soft(span(time, 0, LIGHT - 0.26))})`; c.lineWidth = 0.5; c.stroke(shape); });
    else {
      const grow = ease(0.3 + late / 0.3), x = span(late, 0, 1.1);
      glow(heart.x, heart.y, unit * 30, 0.3 + 0.5 * Math.exp(-late * 8));
      ([["#c8350c", 1.08], ["#f2761b", 0.92], ["#ffb23e", 0.68], ["#fff0c4", 0.4]] as const).forEach(([colour, size], i) => flame(size * grow, i * 1.7, () => { c.fillStyle = colour; c.fill(shape); }));
      if (x < 1) { c.strokeStyle = `rgb(255 170 90 / ${1 - x})`; c.lineWidth = 3; c.beginPath(); c.arc(heart.x, heart.y, ease(x) * Math.max(w, h), 0, 7); c.stroke(); }
    }
    c.globalCompositeOperation = "lighter";
    for (const b of bits) {
      const a = Math.min(1, b.age * 14) * (1 - b.age / b.life);
      if (b.z > 0.5) glow(b.x, b.y, b.size, a * 0.4);
      else { c.fillStyle = `rgb(255 ${150 + 90 * a} ${60 + 120 * a} / ${a})`; c.beginPath(); c.arc(b.x, b.y, b.size * 0.6, 0, 7); c.fill(); }
    }
    const land = span(time, FALL, HIT), size = land > 0 && land < 1 ? 2.5 - 1.5 * land ** 2.4 : 1, heat = Math.exp(-Math.max(0, after) * 1.6);
    c.globalCompositeOperation = "source-over";
    c.textAlign = "center";
    c.translate(num.x, num.y);
    c.scale(size, size);
    c.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    c.fillStyle = land ? `rgb(255 ${255 - 110 * heat} ${245 - 190 * heat})` : `rgb(255 255 255 / ${1 - span(time, BURN, BURNT)})`;
    c.fillText(land ? String(n) : from, 0, parseFloat(css.fontSize) * 0.355);
  }

  /* The clock */
  let raf = 0, last = 0, late = 0, frames = 0, ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    if (time) tell("out");
    cancelAnimationFrame(raf);
    seen.disconnect();
    resized.disconnect();
    canvas.removeEventListener("webglcontextlost", fail);
    stage.removeEventListener("pointermove", onMove);
    stage.removeEventListener("pointerleave", onLeave);
    kit?.free();
    canvas.remove();
  };
  function fail() { if (!ended) { end(); onFail(); } }
  const safely = (f: () => void) => { try { f(); } catch { fail(); } };
  const loop = (now: number) => safely(() => {
    raf = requestAnimationFrame(loop);
    const ms = last ? now - last : 16;
    last = now;
    late = ms > 250 ? late + 3 : ms > 21 ? late + 1 : Math.max(0, late - 0.25);
    // Too slow: a coarser fire and fewer embers, and then a coarser picture.
    if (late > 10 && scale > 0.26) {
      late = 0;
      scale *= 0.78;
      most = Math.max(260, Math.round(most * 0.7));
      if (scale < 0.5 && cap > 0.75) { cap = Math.max(0.75, Math.min(dpr, cap) - 0.5); measure(); } else sizeLow();
    }
    // The reader can change the theme while it burns.
    if (++frames % 30 === 0) readColour();
    step(Math.min(ms, 50) / 1000);
    draw();
  });
  // It starts when a good part of it is on the screen. Off the screen, nothing draws. In a hidden tab the browser stops the frames itself.
  const seen = new IntersectionObserver(([e]) => {
    const enough = e!.intersectionRatio >= 0.35 || e!.intersectionRect.height > innerHeight * 0.4;
    if (!e!.isIntersecting) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !still && (time > 0 || enough)) { last = 0; raf = requestAnimationFrame(loop); }
  }, { threshold: [0, 0.35] });
  const resized = new ResizeObserver(() => { if (canvas.clientWidth && (canvas.clientWidth !== w || canvas.clientHeight !== h)) safely(() => { measure(); if (still) draw(); }); });

  try {
    if (still) while (time < END + 1.6) step(1 / 60);
    if (still) options.onBeat?.("still");
    draw();
    if (gl && !still) {
      // A computer that draws this without a graphics chip gets the plain version.
      const start = performance.now();
      draw();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      if (performance.now() - start > 70) { end(); return ignite(stage, { ...options, plain: true }); }
    }
  } catch (error) {
    end();
    throw error;
  }
  canvas.addEventListener("webglcontextlost", fail);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerleave", onLeave);
  seen.observe(canvas);
  resized.observe(canvas);
  return end;
}
