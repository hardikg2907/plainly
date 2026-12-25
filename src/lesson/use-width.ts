import { type RefObject, useLayoutEffect, useState } from "react";

/** The width of an element in whole pixels. Before the first measure, and where nothing is drawn, it is `first`. */
export function useWidth(ref: RefObject<HTMLElement | null>, first: number) {
  const [width, setWidth] = useState(first);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => { if (el.clientWidth) setWidth(el.clientWidth); };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref]);
  return width;
}
