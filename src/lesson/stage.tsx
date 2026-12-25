import { Component, createRef, type ReactNode } from "react";

const quick = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const running = (root: Element | null) => (root?.getAnimations ? root.getAnimations({ subtree: true }) : []);
/** Jumps to the end of every movement inside `root`. Returns false when nothing moved. */
export function settle(root: Element | null) {
  const all = running(root).filter((a) => a.playState !== "finished");
  all.forEach((a) => a.finish());
  return all.length > 0;
}

export const stands = (root: Element | null) => running(root).every((a) => a.playState === "finished");

/** No picture takes longer. After this time the words come in any case. */
const MOST = 2500;
/** Calls back when nothing inside `root` moves any more. A drawing with `data-early` has no size yet, so its movement comes in a moment. The returned function takes the wish back. */
export function whenStill(root: Element | null, done: () => void) {
  const end = performance.now() + MOST;
  let live = true;
  const look = () => {
    if (!live) return;
    const all = running(root).filter((a) => a.playState !== "finished"), rest = end - performance.now();
    if (rest <= 0 || (!all.length && !root?.querySelector("[data-rewind], [data-early]"))) done();
    else if (all.length) void Promise.race([Promise.allSettled(all.map((a) => a.finished)), new Promise((ok) => setTimeout(ok, rest))]).then(look);
    else requestAnimationFrame(look);
  };
  look();
  return () => { live = false; };
}

interface Props {
  /** The beat of the scene. */
  at: number;
  /** Goes up when the reader asks to see the beat again. */
  replay: number;
  /** Shows the end of the beat at once, for a reader who goes back. */
  still: boolean;
  /** Begins at the beat before it, so that the first beat of a step can move too. */
  enter?: boolean;
  children: (at: number) => ReactNode;
}
interface State { shown: number; at: number; replay: number; rewind: boolean }
type Places = Map<string, { left: number; top: number; color: string }>;
const placeOf = (el: HTMLElement) => { const { left, top } = el.getBoundingClientRect(); return { left, top, color: getComputedStyle(el).backgroundColor }; };

/**
 * Moves the parts of a scene. A scene only says how each beat looks. Every element with `data-flip="name"` glides from its
 * old place to its new one, even into another parent. New elements come in with the CSS classes in scenes.css.
 */
export class Stage extends Component<Props, State, Places> {
  root = createRef<HTMLDivElement>();
  state: State = { shown: this.enters() ? this.props.at - 1 : this.props.at, at: this.props.at, replay: this.props.replay, rewind: this.enters() };

  static getDerivedStateFromProps(p: Props, s: State): Partial<State> | null {
    if (p.at !== s.at) return { at: p.at, shown: p.at, replay: p.replay, rewind: false };
    // To play a beat again, the scene first stands at the beat before it for one unseen render.
    if (p.replay !== s.replay) return { replay: p.replay, shown: p.at - 1, rewind: true };
    return null;
  }
  enters() {
    return Boolean(this.props.enter) && !this.props.still && this.props.at > 0 && !quick();
  }
  parts() {
    return [...(this.root.current?.querySelectorAll<HTMLElement>("[data-flip]") ?? [])];
  }
  getSnapshotBeforeUpdate(): Places {
    return new Map(this.parts().map((el) => [el.dataset.flip!, placeOf(el)]));
  }
  componentDidMount() {
    if (this.props.still) settle(this.root.current);
    // The first place must be on the screen before anything can leave it.
    if (this.state.rewind) requestAnimationFrame(() => requestAnimationFrame(() => { if (this.root.current) this.setState({ shown: this.state.at, rewind: false }); }));
  }
  componentDidUpdate(_: Props, old: State, before: Places) {
    if (this.state.rewind && !old.rewind) {
      settle(this.root.current);
      this.setState({ shown: this.props.at, rewind: false });
    } else if (this.props.still) settle(this.root.current);
    else if (old.shown !== this.state.shown) this.glide(before);
  }
  glide(before: Places) {
    if (quick()) return;
    const parts = this.parts().filter((el) => typeof el.animate === "function");
    for (const el of parts) for (const a of el.getAnimations()) {
      if (a.id === "glide") a.cancel();
      // A part that was already there travels. It must not come in a second time when its parent changed.
      else if ("animationName" in a && before.has(el.dataset.flip!)) a.finish();
    }
    const now = new Map(parts.map((el) => [el, placeOf(el)]));
    const shift = (el: HTMLElement) => { const a = before.get(el.dataset.flip!), b = now.get(el); return a && b ? { x: a.left - b.left, y: a.top - b.top } : null; };
    for (const el of parts) {
      const own = shift(el);
      if (!own) continue;
      // A part inside a moving part travels with it, so only its own share is left.
      const outer = el.parentElement?.closest<HTMLElement>("[data-flip]");
      const carried = (outer && shift(outer)) || { x: 0, y: 0 };
      const x = own.x - carried.x, y = own.y - carried.y;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
      const from = before.get(el.dataset.flip!)!.color, to = now.get(el)!.color;
      const color = (backgroundColor: string) => (from === to ? {} : { backgroundColor });
      el.animate([{ transform: `translate(${x}px, ${y}px)`, ...color(from) }, { transform: "none", ...color(to) }], { id: "glide", duration: 600, delay: Number(el.dataset.wait ?? 0), easing: "cubic-bezier(0.3, 0.1, 0.2, 1)", fill: "backwards" });
    }
  }
  render() {
    return <div ref={this.root} data-rewind={this.state.rewind ? "" : undefined} className="lesson-stage">{this.state.shown < 0 ? null : this.props.children(this.state.shown)}</div>;
  }
}
