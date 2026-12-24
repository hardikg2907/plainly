import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/components/link";
import { ThemeButton } from "@/components/theme-button";
import { Button } from "@/components/ui/button";

export function LessonBar({ title, done, total, children }: { title: string; done: number; total: number; children?: ReactNode }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b px-2 sm:gap-5 sm:px-4">
      <Button asChild variant="ghost" size="icon">
        <Link to="/" aria-label="Close the lesson"><XIcon /></Link>
      </Button>
      <h1 tabIndex={-1} className="line-clamp-2 max-w-[60%] text-[14px] leading-tight font-medium sm:max-w-none sm:text-[15px]">{title}</h1>
      <div role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="h-[3px] min-w-10 flex-1 rounded-full bg-border">
        <div className="h-full rounded-full bg-foreground transition-[width] duration-300" style={{ width: `${(100 * done) / total}%` }} />
      </div>
      <div className="w-12 text-right">{children}</div>
      <ThemeButton className="max-sm:hidden" />
    </header>
  );
}
