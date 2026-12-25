import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { traffic } from "@/content/lessons/measure";
import { type Method, recall } from "@/lib/search";
import { Bars, Say } from "../scenes/shapes";
import { Label } from "./parts";

const counts = (m: Method) => ({ plain: recall(m, "plain"), code: recall(m, "code") });

export default function Traffic({ at }: { at?: number }) {
  const code = recall("meaning", "code").n, total = recall("meaning").n;
  // Starts at the mix of the test set, so the first view matches the total in the question.
  const [share, setShare] = useState(at ?? Math.round((100 * code) / total));
  const rows = [["Old: vector search", counts("meaning")], ["New: both, joined", counts("position")]] as const;
  const values = rows.map(([, r]) => traffic(r, share / 100));
  const best = Math.max(...values);
  return (
    <div>
      <h3 className="t-title">Right page in the first three, for your mix</h3>
      <Bars glide label="8.8em" room="8em" gap="0.8em" thick="2.1em" rows={rows.map(([label], i) => ({
        id: label, label, value: values[i]!, strong: values[i] === best, tone: i ? "ink" as const : "meaning" as const,
        text: <>{Math.round(100 * values[i]!)}%{values[i] === best ? <Say tone="ok" className="ml-[0.7em]">higher</Say> : null}</>,
      }))} />
      <p aria-live="polite" className="sr-only">{rows.map(([name], i) => `${name}: ${Math.round(100 * values[i]!)}%`).join(", ")}</p>
      <div className="mt-[2em]">
        <p className="mb-[1em] flex items-baseline justify-between gap-4 font-medium"><span>Customer questions that contain a code</span><b className="text-[1.3em] leading-none font-semibold">{share}%</b></p>
        <Slider min={0} max={100} step={1} value={[share]} onValueChange={([v]) => setShare(v!)} thumbLabel="Share of customer questions that contain a code, in percent" />
      </div>
      <Label className="mt-[1.4em]">Move the point, and see where the winner changes.</Label>
    </div>
  );
}
