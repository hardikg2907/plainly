import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Label } from "./parts";

export default function Angle({ at = 60 }: { at?: number }) {
  const [angle, setAngle] = useState(at);
  const rad = (angle * Math.PI) / 180;
  const score = Math.cos(rad);
  const shown = (Math.abs(score) < 0.005 ? 0 : score).toFixed(2);
  const end = { x: 200 + 150 * Math.cos(rad), y: 170 - 150 * Math.sin(rad) };
  const arrow = (x: number, y: number, dashed?: boolean) => (
    <line x1="200" y1="170" x2={x} y2={y} strokeWidth="3" strokeDasharray={dashed ? "7 5" : undefined} className="stroke-meaning" markerEnd="url(#head)" />
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <svg viewBox="0 0 400 190" className="w-full max-w-[400px]" role="img" aria-label={`Two arrows with an angle of ${angle} degrees between them.`}>
          <defs><marker id="head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" className="fill-meaning" /></marker></defs>
          <path d={`M245 170 A45 45 0 0 0 ${200 + 45 * Math.cos(rad)} ${170 - 45 * Math.sin(rad)}`} fill="none" className="stroke-foreground" />
          {arrow(350, 170)}
          {arrow(end.x, end.y, true)}
          <circle cx="200" cy="170" r="5" className="fill-foreground" />
        </svg>
        <p aria-live="polite">
          <span className="block font-serif text-[52px] leading-none">{shown}</span>
          <Label>cosine similarity</Label>
        </p>
      </div>
      <div className="flex justify-between text-[14px]"><span>Angle between the arrows</span><b>{angle}°</b></div>
      <Slider min={0} max={180} step={1} value={[angle]} onValueChange={([v]) => setAngle(v!)} thumbLabel="Angle between the arrows, in degrees" />
      <Label>The solid arrow is one text. The dashed arrow is another.</Label>
    </div>
  );
}
