import { useEffect, useState } from "react";
import { holdIdle } from "@/lib/idle";

/** Shows that a click worked when the new page takes a moment. A page that is there at once shows nothing. */
export function Waiting({ busy }: { busy: boolean }) {
  const [sign, setSign] = useState<"none" | "line" | "text">("none");
  useEffect(() => {
    if (!busy) return;
    holdIdle(true);
    const line = setTimeout(() => setSign("line"), 200), text = setTimeout(() => setSign("text"), 1000);
    return () => { clearTimeout(line); clearTimeout(text); setSign("none"); holdIdle(false); };
  }, [busy]);
  const now = busy ? sign : "none";
  return (
    <>
      {/* Always in the page, or a screen reader would miss the text. */}
      <p role="status" className="sr-only">{now === "text" ? "The page is loading." : ""}</p>
      {now === "none" ? null : <div aria-hidden="true" data-wait-line="" className="wait-line" />}
    </>
  );
}
