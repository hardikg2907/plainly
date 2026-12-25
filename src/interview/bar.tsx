import { XIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { Link } from "@/components/link";
import { ThemeButton } from "@/components/theme-button";
import { useEscape } from "@/lib/escape";
import { go } from "@/lib/router";

const BACK = "/interview";

export function QuestionBar({ title }: { title: string }) {
  useEscape(() => go(BACK));
  return (
    <header className="lesson-bar">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton asChild label="Close the question" keys="Esc" aria-keyshortcuts="Escape"><Link to={BACK}><XIcon className="!size-[1.375rem]" /></Link></IconButton>
        <h1 tabIndex={-1} className="type-row min-[600px]:truncate max-[599px]:line-clamp-2 max-[599px]:text-[0.9375rem] max-[599px]:leading-[1.15] max-[599px]:text-balance"><span className="font-normal text-muted-foreground max-[599px]:sr-only">Interview: </span>{title}</h1>
      </div>
      {/* It holds the middle column, so the theme button stands at the right. */}
      <span className="max-[899px]:hidden" />
      <div className="flex items-center justify-end gap-1"><ThemeButton className="max-[599px]:hidden" /></div>
    </header>
  );
}
