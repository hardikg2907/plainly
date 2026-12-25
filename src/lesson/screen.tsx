import { ArrowLeftIcon, CornerDownLeftIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { IconButton } from "@/components/icon-button";
import { Button } from "@/components/ui/button";
import { saveFailed } from "@/lib/store";
import { cn } from "@/lib/utils";
import "./lesson.css";

/** The top bar, the lesson, and the bottom bar. A page without a next step leaves the bottom bar out. */
export function Screen({ bar, foot, children }: { bar: ReactNode; foot?: ReactNode; children: ReactNode }) {
  return <div className="lesson">{bar}{children}{foot}</div>;
}

/** The one button that goes on. The code finds it by its id, to give it focus after an answer. */
export function MainButton({ children, enter = true, className, ...props }: ComponentProps<typeof Button> & { enter?: boolean }) {
  return (
    <Button id="next" size="lg" aria-keyshortcuts={enter ? "Enter" : undefined} className={cn("px-6 text-[1.125rem] max-[599px]:px-5 max-[599px]:text-[1.0625rem] max-[399px]:px-3 max-[399px]:text-base disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100 aria-disabled:bg-secondary aria-disabled:text-muted-foreground", className)} {...props}>
      {children}
      {enter ? <CornerDownLeftIcon aria-hidden="true" strokeWidth={2.2} className="max-[599px]:hidden" /> : null}
    </Button>
  );
}
export const focusNext = () => document.getElementById("next")?.focus({ preventScroll: true });
/** Enter does what the main button does, so the two can never differ. */
export const pressNext = () => document.getElementById("next")?.click();

interface FootProps {
  /** Left out where there is nothing to go back to. The button stands in the margin, so the main button never moves. */
  onBack?: () => void;
  /** Two buttons stand in it, and on a phone the second one gets its own line. */
  two?: boolean;
  children: ReactNode;
}
export function Foot({ onBack, two, children }: FootProps) {
  return (
    <footer className={cn("lesson-foot", two && "lesson-foot-two")}>
      <IconButton variant="outline" label="Back" keys="←" data-tip-side="top" aria-keyshortcuts="Backspace ArrowLeft" className="lesson-back size-12" disabled={!onBack} onClick={onBack}><ArrowLeftIcon /></IconButton>
      {children}
      {saveFailed ? <p role="alert" className="type-small ml-auto text-bad">Your browser did not save this step.</p> : null}
    </footer>
  );
}

/** True for a key press that belongs to a text field, a slider or a dialog. */
export const isTyping = (e: KeyboardEvent) => e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat || Boolean((e.target as HTMLElement).closest?.("input, textarea, select, [contenteditable], [role=dialog], [role=listbox]") || (e.key !== "Enter" && (e.target as HTMLElement).closest?.("[role=slider]")));
/** A focused button or link handles Enter by itself. */
export const onControl = (e: KeyboardEvent) => Boolean((e.target as HTMLElement).closest?.("button, a, summary"));
