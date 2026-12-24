import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { tokensPerPage } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Label } from "./parts";

const LIMIT = 200_000;
const MAX_PAGES = 5000;

export default function Tokens({ at = 40 }: { at?: number }) {
  const [pages, setPages] = useState(at);
  const tokens = pages * tokensPerPage;
  const over = tokens > LIMIT;
  const scale = MAX_PAGES * tokensPerPage;
  const max = Math.max(scale, LIMIT * 1.25);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-3 flex justify-between gap-4 text-[14px]"><span id="pages-label">Pages sent with each question</span><b>{pages.toLocaleString("en-US")} pages</b></div>
        <Slider min={40} max={MAX_PAGES} step={10} value={[pages]} onValueChange={([v]) => setPages(v!)} thumbLabel="Pages sent with each question" />
      </div>
      <div aria-live="polite">
        <p className={cn("font-serif text-[44px] leading-none", over && "text-bad")}>{tokens.toLocaleString("en-US")}</p>
        <Label>tokens for every question, before the model writes a word</Label>
      </div>
      <div>
        <div aria-hidden="true" className="relative h-4 rounded-full bg-muted">
          <div className={cn("h-full rounded-full", over ? "bg-bad" : "bg-foreground")} style={{ width: `${Math.max(1, (100 * tokens) / max)}%` }} />
          <div className="absolute -top-1.5 -bottom-1.5 w-0.5 bg-foreground" style={{ left: `${(100 * LIMIT) / max}%` }} />
        </div>
        <p className="mt-2 flex flex-wrap justify-between gap-2 text-[14px]">
          <span className="text-muted-foreground">The line is a limit of {LIMIT.toLocaleString("en-US")} tokens.</span>
          <b className={over ? "text-bad" : "text-good"}>{over ? "✕ Over the limit" : "✓ It fits"}</b>
        </p>
      </div>
    </div>
  );
}
