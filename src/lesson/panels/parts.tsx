import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Method } from "@/lib/search";

export const METHOD: Record<Method, { name: string; text: string; head: string; digits: number }> = {
  meaning: { name: "Vector search", text: "text-meaning", head: "border-meaning", digits: 2 },
  keyword: { name: "Keyword search", text: "text-keyword", head: "border-keyword", digits: 1 },
  sum: { name: "Scores added", text: "", head: "border-foreground", digits: 2 },
  position: { name: "Joined by place", text: "", head: "border-foreground", digits: 4 },
  router: { name: "Keyword only for codes", text: "", head: "border-foreground", digits: 2 },
};

export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("t-small text-muted-foreground", className)}>{children}</p>;
}

/** A help page's text, split at its section headings. */
export const sections = (body: string) =>
  body.split(/^## /m).filter(Boolean).map((s) => {
    const [head = "", ...rest] = s.split("\n");
    return { head, text: rest.join("\n").trim() };
  });

const FOUND = "underline decoration-2 underline-offset-[0.2em]";
const MARK = { keyword: `${FOUND} bg-keyword-soft decoration-keyword`, plain: `${FOUND} bg-accent decoration-foreground`, /** Other words for the same thing: nothing was found, so it is a frame and not a line. */ other: "mx-[0.12em] bg-transparent outline-2 outline-dashed outline-meaning" };
/** Marks each of the words inside the text. Weight, a line or a frame show it too, not only colour. */
export function marked(text: string, words: string[], tone: keyof typeof MARK = "keyword") {
  if (!words.length) return text;
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text.split(new RegExp(`(\\b(?:${escaped.join("|")})\\b)`, "gi")).map((part, i) =>
    i % 2 ? <mark key={i} className={cn("rounded-[0.1875rem] px-[0.15em] font-semibold text-foreground", MARK[tone])}>{part}</mark> : part,
  );
}
