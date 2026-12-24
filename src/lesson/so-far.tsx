import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function SoFar({ lines }: { lines: string[] }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm">So far ({lines.length})</Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="max-h-[60vh] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto">
        {lines.length ? (
          <ol className="flex list-decimal flex-col gap-2 pl-5 font-serif text-[16px] leading-snug">
            {lines.map((line) => <li key={line}><RichText text={line} words={false} /></li>)}
          </ol>
        ) : <p className="text-muted-foreground">Finish a step, and its main point shows here.</p>}
      </PopoverContent>
    </Popover>
  );
}
