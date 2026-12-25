import { type RefObject, useLayoutEffect, useState } from "react";

/** The size of the site: 1 when one rem is 16 px. index.css sets it for a laptop, and the reader's own font size changes it too. */
const scaleNow = () => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
const SMALLEST = 13;

/**
 * The room for a drawing, in units that grow with the text: one unit is 1/16 rem. Before the first measure, and where nothing is drawn, it is `first`.
 * Draw in units and give the svg its size with `rem()`, so a new size of the site also changes the drawing and starts a new measure.
 */
export function useRoom(ref: RefObject<HTMLElement | null>, first: number) {
  const [room, setRoom] = useState({ width: first, scale: 1 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const scale = scaleNow(), width = el.clientWidth / scale;
      if (width) setRoom((old) => (old.width === width && old.scale === scale ? old : { width, scale }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref]);
  return room;
}

export const rem = (units: number) => `${units / 16}rem`;
/** A font size in units that stays readable when the site is smaller than its full size. */
export const readable = (size: number, scale: number) => (scale < 1 ? Math.max(size, SMALLEST / scale) : size);
