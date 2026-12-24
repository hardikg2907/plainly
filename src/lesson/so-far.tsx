import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const KeptLines = ({ lines }: { lines: string[] }) => (
  <ol className="flex list-decimal flex-col gap-2 pl-5 font-serif text-[17px] leading-snug marker:text-muted-foreground">
    {lines.map((line) => <li key={line}><RichText text={line} words={false} /></li>)}
  </ol>
);

export function SoFar({ lines }: { lines: string[] }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm">So far ({lines.length})</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="So far" side="top" align="end" className="max-h-[60vh] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto">
        {lines.length ? <KeptLines lines={lines} /> : <p className="text-muted-foreground">Finish a step, and its main point shows here.</p>}
      </PopoverContent>
    </Popover>
  );
}
