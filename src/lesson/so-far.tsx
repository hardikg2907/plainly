import { ListIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { RichText } from "@/components/rich-text";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const KeptLines = ({ lines }: { lines: string[] }) => (
  <ol className="flex flex-col gap-3">
    {lines.map((line, i) => (
      <li key={line} className="flex gap-3 type-body">
        <span aria-hidden="true" className="w-4 shrink-0 font-semibold text-muted-foreground">{i + 1}</span>
        <span><RichText text={line} words={false} /></span>
      </li>
    ))}
  </ol>
);

/** The main points of the finished steps, one press away. */
export function SoFar({ lines }: { lines: string[] }) {
  return (
    <Popover>
      <PopoverTrigger asChild><IconButton label="So far"><ListIcon /></IconButton></PopoverTrigger>
      <PopoverContent aria-label="So far" side="bottom" align="end" sideOffset={10} collisionPadding={12} className="max-h-[70dvh] w-[25rem] max-w-[calc(100vw-1.5rem)] overflow-y-auto p-5">
        <p className="type-row mb-3">So far</p>
        {lines.length ? <KeptLines lines={lines} /> : <p className="type-body text-muted-foreground">Finish a step, and its main point shows here.</p>}
      </PopoverContent>
    </Popover>
  );
}
