import { useEffect, useState } from "react";
import { useMedia } from "@/lib/media";

/** Counts once from the old score to the new one. Screen readers get the final number at once. */
export function CountUp({ from, to }: { from: number; to: number }) {
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const [shown, setShown] = useState(from);
  useEffect(() => {
    if (still || from === to) return;
    let frame = 0, began: number | null = null;
    const tick = (now: number) => {
      began ??= now;
      const part = Math.min(1, (now - began) / 600);
      setShown(Math.round(from + (to - from) * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, still]);
  return (
    <>
      <span aria-hidden="true" className="tabular-nums">{still || from === to ? to : shown}</span>
      <span className="sr-only">{to}</span>
    </>
  );
}
