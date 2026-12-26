import { CircleCheckIcon, XIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { Link } from "@/components/link";
import { ThemeButton } from "@/components/theme-button";
import { useEscape } from "@/lib/escape";
import { go } from "@/lib/router";

interface Props { title: string; /** The question on screen, from 1. Left out when there is none. */ at?: number; fill?: number[] }

/** The bar of the lesson, with one segment for each of the three questions. */
export function RoundBar({ title, at = 0, fill }: Props) {
  const done = fill?.every((f) => f === 1) && at > fill.length;
  useEscape(() => go("/interview"));
  return (
    <header className="lesson-bar">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton asChild label="Close the round" keys="Esc" aria-keyshortcuts="Escape"><Link to="/interview"><XIcon className="!size-[1.375rem]" /></Link></IconButton>
        <h1 tabIndex={-1} className="type-row min-[600px]:truncate max-[599px]:line-clamp-2 max-[599px]:text-[0.9375rem] max-[599px]:leading-[1.15] max-[599px]:text-balance"><span className="font-normal text-muted-foreground max-[599px]:sr-only">Follow-up: </span>{title}</h1>
      </div>
      {fill ? (
        <div className="lesson-count flex items-center gap-4">
          <div role="progressbar" aria-label="Progress of the round" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((100 * fill.reduce((a, b) => a + b)) / fill.length)} aria-valuetext={done ? "Round finished" : `Question ${at} of ${fill.length}`} className="flex flex-1 gap-1.5">
            {fill.map((share, i) => (
              <span key={i} className="h-[0.3125rem] flex-1 overflow-hidden rounded-[0.1875rem] bg-track">
                <span className="block h-full w-full origin-left bg-ring transition-transform duration-300 ease-out" style={{ transform: `scaleX(${share})` }} />
              </span>
            ))}
          </div>
          <p aria-hidden="true" className="type-label flex min-w-[3.2em] items-center gap-1.5 font-medium whitespace-nowrap text-muted-foreground max-[899px]:text-sm">
            {done ? <><CircleCheckIcon className="size-[1.125rem] text-good" />Done</> : `${at} of ${fill.length}`}
          </p>
        </div>
      ) : <span />}
      <div className="flex items-center justify-end gap-1"><ThemeButton className="max-[599px]:hidden" /></div>
    </header>
  );
}
