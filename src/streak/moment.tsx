import { CheckIcon } from "lucide-react";
import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import { dayKey, sayDay } from "@/lib/dates";
import { STILL, useMedia } from "@/lib/media";
import { get, type Progress } from "@/lib/store";
import { nextPlanned, runs } from "@/lib/streak";
import { week } from "@/progress/logic";
import { fireSound } from "@/sound/play";
import { FLAME, lookOf } from "./looks";
import "./moment.css";

/** After this time without the fire, the reader sees the still picture. */
const PATIENCE = 1500;
const LETTERS = "MTWTFSS";

/** The words fit a good result and a weak one, and they never speak about a break. */
function lines(p: Progress, today: string) {
  const { now } = runs(p, today), next = nextPlanned(p, today);
  const start = p.activeDays.length === 1 ? "Your first one. " : now === 1 ? "Today counts. " : "";
  return { now, name: now === 1 ? "study day" : "study days in a row", then: start + (next ? `The next planned day is ${sayDay(next, today).replace(/^on /, "")}.` : "Come back on any day that suits you.") };
}

/** The study day as an event: a fire, the number of days in a row, and this week. Only `useStudyMoment` shows it. */
export function Moment({ load }: { load: () => Promise<typeof import("./fire")> }) {
  // The day that just counted. It stays, also when midnight passes on this screen.
  const [{ days, now, name, then, look, today }] = useState(() => { const p = get(), today = dayKey(), words = lines(p, today); return { ...words, today, look: lookOf(words.now), days: week(p, today) }; });
  const [state, setState] = useState<"wait" | "fire" | "still">("wait");
  const still = useMedia(STILL), box = useRef<HTMLElement>(null);
  const start = useEffectEvent((fire: typeof import("./fire")) => fire.ignite(box.current!, { n: now, still, onFail: () => setState("still"), onBeat: fireSound }));
  useEffect(() => {
    let end = () => {}, over = false;
    const rest = () => { if (!over) { over = true; setState("still"); } };
    const timer = setTimeout(rest, PATIENCE);
    load().then((fire) => {
      if (over) return;
      end = start(fire);
      clearTimeout(timer);
      setState("fire");
    }).catch(rest);
    return () => { over = true; clearTimeout(timer); end(); };
  }, [load]);
  return (
    <section ref={box} aria-label="Study days" data-state={state} className="moment" style={{ "--size": look.size, "--phone": `${look.phone}rem`, "--number": look.number, "--tall": look.tall ?? 1 } as CSSProperties}>
      <div className="moment-in">
        <div data-flame className="moment-flame"><svg aria-hidden="true" viewBox="0 0 24 24"><path d={FLAME} /><path d={FLAME} /><path d={FLAME} /></svg></div>
        <p data-number className="moment-number">{now}</p>
        <p data-words className="moment-name">{name}</p>
        <p data-words className="moment-then">{then}</p>
        <ol aria-hidden="true" className="moment-week">
          {days.map((d, i) => (
            <li key={d.day} data-planned={d.planned || undefined} data-now={d.day === today || undefined}>
              <b data-words>{LETTERS[i]}</b>
              <span data-day data-on={d.done || undefined} data-today={d.day === today || undefined}>{d.done ? <CheckIcon strokeWidth={3} /> : null}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
