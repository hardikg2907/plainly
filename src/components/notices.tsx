import { Button } from "@/components/ui/button";
import { dismiss, hold, notify, release, useNotice } from "@/lib/notice";
import { cn } from "@/lib/utils";

/** The message at the lower edge. The region is always in the page, or a screen reader would miss the first message. */
export function Notices({ high }: { high?: boolean }) {
  const now = useNotice();
  const undo = () => { now?.undo?.(); dismiss(); notify("Everything is back as it was."); };
  return (
    <div role="status" aria-live="polite" className={cn("pointer-events-none fixed inset-x-4 z-60 flex justify-center min-[900px]:inset-x-6 min-[900px]:justify-end", high ? "bottom-24" : "bottom-6")}>
      {now ? (
        <div key={now.id} inert={now.leaves} onPointerEnter={hold} onPointerLeave={release} onFocus={hold} onBlur={release} className={cn("pointer-events-auto flex max-w-xl items-center gap-4 rounded-lg bg-foreground px-4 py-3 font-medium text-background shadow-lg", now.leaves ? "animate-fade-out" : "animate-rise", now.late && !now.leaves && "[animation-delay:250ms]")}>
          {now.text}
          {now.undo ? <Button variant="outline" size="sm" className="text-foreground" onClick={undo}>Undo</Button> : null}
        </div>
      ) : null}
    </div>
  );
}
