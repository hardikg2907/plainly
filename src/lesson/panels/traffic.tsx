import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { traffic } from "@/content/lessons/measure";
import { type Method, recall } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Label } from "./parts";

const counts = (m: Method) => ({ plain: recall(m, "plain"), code: recall(m, "code") });

export default function Traffic({ at }: { at?: number }) {
  const code = recall("meaning", "code").n, total = recall("meaning").n;
  // Starts at the mix of the test set, so the first view matches the total in the question.
  const [share, setShare] = useState(at ?? Math.round((100 * code) / total));
  const rows = [["Old: vector search", counts("meaning")], ["New: joined by place", counts("position")]] as const;
  const values = rows.map(([, r]) => traffic(r, share / 100));
  const best = Math.max(...values);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-3 flex justify-between gap-4 text-[14px]"><span>Customer questions that contain a code</span><b>{share}%</b></div>
        <Slider min={0} max={100} step={1} value={[share]} onValueChange={([v]) => setShare(v!)} thumbLabel="Share of customer questions that contain a code, in percent" />
      </div>
      <div aria-live="polite" className="flex flex-col gap-3">
        {rows.map(([name], i) => (
          <div key={name}>
            <p className="mb-1 flex justify-between gap-3">
              <span className={cn(values[i] === best && "font-semibold")}>{name}{values[i] === best ? " ★ better" : ""}</span>
              <span className="font-serif text-[24px] tabular-nums">{Math.round(100 * values[i]!)}%</span>
            </p>
            <div aria-hidden="true" className="h-3 rounded-full bg-muted"><div className="h-full rounded-full bg-foreground" style={{ width: `${100 * values[i]!}%` }} /></div>
          </div>
        ))}
      </div>
      <Label>How often the right page is in the top 3, for this mix of questions.</Label>
    </div>
  );
}
