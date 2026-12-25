/* A small bar of hard wood, made with Web Audio and without a file. Times are in seconds. */

interface Stroke { at: number; /** The pitch, as a part of the first tone. */ to: number; /** How hard. */ v: number; /** How long it rings. */ ring: number; dull?: true }
/** One bar, struck in six ways. "Not quite" is lower and softer, and it is never a wrong note. */
const STROKES = {
  choose: [{ at: 0, to: 1, v: 1, ring: 0.6 }],
  right: [{ at: 0, to: 1, v: 0.8, ring: 1 }, { at: 0.032, to: 1.5, v: 0.75, ring: 1.15 }],
  notquite: [{ at: 0, to: 0.8409, v: 1, ring: 0.8, dull: true }],
  next: [{ at: 0, to: 0.75, v: 1, ring: 0.4, dull: true }],
  part: [{ at: 0, to: 1.5, v: 0.75, ring: 0.8 }, { at: 0.075, to: 2, v: 0.8, ring: 1.1 }],
  finished: [{ at: 0, to: 1, v: 0.8, ring: 1.8 }, { at: 0.06, to: 1.5, v: 0.72, ring: 2 }, { at: 0.12, to: 2, v: 0.7, ring: 2.2 }, { at: 0.19, to: 2.5, v: 0.62, ring: 2.6 }],
} satisfies Record<string, Stroke[]>;
export type Small = keyof typeof STROKES;
export const SMALL = Object.keys(STROKES) as Small[];
/** Measured, so that a sound that comes often is quieter than one that comes seldom. */
const LEVEL: Record<Small, number> = { choose: 0.0961, right: 0.1281, notquite: 0.1213, next: 0.0927, part: 0.1034, finished: 0.1319 };
const FIRE = 0.17;

/** The first tone, and its overtones as [ratio, level, seconds until it is 60 dB down]. A bar of wood is not in tune with itself. */
const TONE = 587.33, PARTS = [[1, 1, 0.17], [3.93, 0.2, 0.07], [9.4, 0.035, 0.03]] as const;
/** The pitch of the days before today. */
const WEEK = [1, 1.125, 1.25, 1.5, 1.6818, 2];

/** The story of the fire: the outline (with the seconds until it burns), the fire, the number lands, a day is lit (with its place), today is lit, the still picture, and the end. */
export type Beat = "draw" | "light" | "land" | "day" | "today" | "still" | "out";
export interface Wood {
  /** Several names are one touch: a choice, its result, and what it finished. */
  play: (names: Small[]) => void;
  fire: (beat: Beat, n?: number) => void;
  stop: () => void;
  wake: () => void;
  /** Waits until the speaker runs, but not longer than `until`. */
  awake: (until: number) => Promise<boolean>;
}

/** All sounds in one place. A context for rendering without a speaker takes the same way. */
export function instrument(ctx: BaseAudioContext, rnd: () => number = Math.random) {
  const between = (a: number, b: number) => a + (b - a) * rnd(), rate = ctx.sampleRate;
  const main = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver();
  const noise = ctx.createBuffer(1, rate, rate), walls = ctx.createBuffer(2, Math.round(rate * 0.14), rate);
  const white = noise.getChannelData(0);
  for (let i = 0; i < white.length; i++) white[i] = Math.random() * 2 - 1;
  // A small room, so that a sound does not stop like a switch.
  for (const side of [0, 1]) {
    const d = walls.getChannelData(side);
    let low = 0;
    for (let i = 0; i < d.length; i++) { low += 0.35 * (Math.random() * 2 - 1 - low); d[i] = low * Math.min(1, i / (rate * 0.004)) * Math.exp((-6.9 * i) / d.length); }
  }
  room.buffer = walls;
  wet.gain.value = 0.16;
  room.connect(wet).connect(main).connect(ctx.destination);

  /** Up in a straight line, down to `low` in `fall` seconds, and then to zero, so that nothing clicks. */
  const shape = (at: number, top: number, rise: number, fall: number, low = 0.001) => {
    const g = ctx.createGain(), end = at + rise + fall, out = end + (low > 0.001 ? 1.2 : 0.006);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(top, at + rise);
    g.gain.exponentialRampToValueAtTime(top * low, end);
    g.gain.linearRampToValueAtTime(0, out);
    return { g, end, out: out + 0.002 };
  };
  interface Sweep { rise: number; fall: number; hz: number; hzEnd?: number; low?: number }
  const tone = (to: AudioNode, at: number, top: number, { rise, fall, hz, hzEnd }: Sweep) => {
    const o = ctx.createOscillator(), { g, end, out } = shape(at, top, rise, fall);
    o.frequency.setValueAtTime(hz, at);
    if (hzEnd) o.frequency.exponentialRampToValueAtTime(hzEnd, end);
    o.connect(g).connect(to);
    o.start(at);
    o.stop(out);
  };
  const breath = (to: AudioNode, at: number, top: number, type: BiquadFilterType, q: number, { rise, fall, hz, hzEnd, low }: Sweep) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), { g, end, out } = shape(at, top, rise, fall, low);
    s.buffer = noise;
    s.loop = true;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(hz, at);
    if (hzEnd) f.frequency.exponentialRampToValueAtTime(hzEnd, end);
    s.connect(f).connect(g).connect(to);
    s.start(at, rnd() * 0.9);
    s.stop(out);
  };
  /** Each stroke is a little different, as from a hand. */
  const stroke = (to: AudioNode, at: number, s: Omit<Stroke, "at">) => {
    const v = s.v * between(0.9, 1.08), hz = TONE * s.to * 2 ** (between(-9, 9) / 1200);
    PARTS.forEach(([ratio, level, fall], i) => tone(to, at, level * v * (i && s.dull ? 0.4 : 1) * (i ? between(0.75, 1.2) : 1), { hz: hz * ratio, rise: s.dull ? 0.0033 : 0.0022, fall: fall * s.ring * between(0.94, 1.06) }));
    breath(to, at, 0.55 * v * (s.dull ? 0.6 : 1), "bandpass", 0.7, { hz: between(1320, 1680), rise: 0.0015, fall: 0.022 });
  };
  const bus = (level: number, at: number) => { const g = ctx.createGain(); g.gain.setValueAtTime(level, at); g.connect(main); g.connect(room); return g; };
  const hush = (g: GainNode, at: number, speed: number) => { g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, speed); };

  let last: { g: GainNode; at: number; name: Small } | null = null, flames: GainNode | null = null;
  /** One small sound at a time: a new one takes the place of the one before it. */
  function small(name: Small, at: number) {
    // A result that is on its way goes first, and a repeat within 45 ms would only be louder.
    if (last && (at < last.at || (name === last.name && at - last.at < 0.045))) return;
    if (last) hush(last.g, at, 0.014);
    const g = bus(LEVEL[name], at);
    last = { g, at, name };
    for (const { at: after, ...s } of STROKES[name]) stroke(g, at + after, s);
    setTimeout(() => g.disconnect(), (at - ctx.currentTime + 1.5) * 1000);
  }
  function endFire(speed = 0.05) {
    if (!flames) return;
    const g = flames;
    hush(g, ctx.currentTime, speed);
    flames = null;
    setTimeout(() => g.disconnect(), 1000);
  }
  const chord = (to: AudioNode, at: number) => { for (const [after, pitch, v] of [[0, 1, 0.55], [0.02, 1.5, 0.5], [0.045, 2, 0.48], [0.075, 2.5, 0.42]] as const) stroke(to, at + after, { to: pitch, v, ring: 3.4 }); };
  function fire(beat: Beat, n = 0, at = ctx.currentTime + 0.005) {
    if (beat === "draw" || beat === "out") endFire(beat === "out" ? 0.1 : 0.05);
    if (beat === "out") return;
    const to = (flames ??= bus(FIRE, at)), wood = ctx.createGain();
    wood.gain.value = (1.9 * LEVEL.choose) / FIRE;
    wood.connect(to);
    // The air is drawn in, and stops for a moment before the fire takes it.
    if (beat === "draw") breath(to, at + 0.05, 0.6, "bandpass", 0.8, { hz: 260, hzEnd: 1100, rise: Math.max(0.1, n - 0.26), fall: 0.16 });
    if (beat === "light") {
      breath(to, at, 1.9, "lowpass", 0.3, { hz: 2600, hzEnd: 260, rise: 0.03, fall: 2.4 });
      tone(to, at, 0.8, { hz: 150, hzEnd: 62, rise: 0.012, fall: 0.5 });
      tone(to, at, 0.3, { hz: 262, hzEnd: 124, rise: 0.012, fall: 0.3 });
      // It keeps burning, and gets quiet by itself.
      breath(to, at + 0.1, 1.3, "lowpass", 0.4, { hz: 800, hzEnd: 500, rise: 0.5, fall: 3.6, low: 0.12 });
      for (let t = 0.25; t < 4.6; t += between(0.03, 0.2) * (1 + t * 0.55)) breath(to, at + t, between(0.4, 2.6) * (1 - t / 5), "bandpass", 1.6, { hz: between(1300, 3600), rise: 0.0012, fall: between(0.008, 0.026) });
    }
    if (beat === "land") {
      tone(to, at, 0.6, { hz: 210, hzEnd: 105, rise: 0.006, fall: 0.26 });
      stroke(wood, at, { to: 0.5, v: 1.25, ring: 2.2 });
    }
    if (beat === "day") stroke(wood, at, { to: WEEK[n] ?? 2, v: 0.34, ring: 0.7 });
    if (beat === "today") chord(wood, at);
    // The still picture is there at once, together with the sound of the finished lesson.
    if (beat === "still") chord(wood, at + 0.6);
  }
  return {
    play(names: Small[], at = ctx.currentTime + 0.005) { for (const name of names) { small(name, at); at += name === "choose" ? 0.11 : 0.42; } },
    fire,
    stop() { if (last) hush(last.g, ctx.currentTime, 0.02); last = null; endFire(0.03); },
  };
}

export function makeWood(): Wood {
  const ctx = new AudioContext({ latencyHint: "interactive" }), { play, fire, stop } = instrument(ctx);
  // A browser can refuse until the next press, and that is no fault.
  const wake = () => { if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {}); };
  // The fire stops with its picture in a hidden tab, and goes on with it.
  document.addEventListener("visibilitychange", () => { if (document.hidden) void ctx.suspend(); else wake(); });
  return {
    play: (names) => play(names), fire: (beat, n) => fire(beat, n), stop, wake,
    async awake(until) {
      wake();
      // A speaker can say that it runs before its clock does, and then the first sounds would fall together.
      while (ctx.state !== "running" || ctx.currentTime === 0) {
        if (performance.now() > until) return false;
        await new Promise((r) => setTimeout(r, 10));
      }
      return true;
    },
  };
}
