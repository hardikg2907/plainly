import { type RefObject, useLayoutEffect, useState } from "react";
import { settle, stands } from "./stage";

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

/** `calm` means that nothing moved when this size came. */
interface Box { width: number; height: number; calm: boolean }

/** Like `useRoom`, for a drawing that also fills the height of its place. Nothing is drawn before the first measure, so nothing glides in from a guess. */
export function useBox(ref: RefObject<HTMLElement | null>, first: { width: number; height: number }) {
  const [box, setBox] = useState<Box | null>(null);
  const { width, height } = first;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const scale = scaleNow(), next = el.clientWidth ? { width: Math.round(el.clientWidth / scale), height: Math.round(el.clientHeight / scale) } : { width, height };
      const calm = stands(el);
      setBox((old) => (old?.width === next.width && old.height === next.height ? old : { ...next, calm: calm && old !== null }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, width, height]);
  return box;
}

/** A new window size puts everything at its new place at once. A picture that moves already goes on to the new place. Call it after every other movement. */
export function useCalm(ref: RefObject<HTMLElement | null>, box: Box | null) {
  useLayoutEffect(() => { if (box?.calm) settle(ref.current); }, [ref, box]);
}

export const rem = (units: number) => `${units / 16}rem`;
/** A font size in units that stays readable when the site is smaller than its full size. */
export const readable = (size: number, scale: number) => (scale < 1 ? Math.max(size, SMALLEST / scale) : size);
