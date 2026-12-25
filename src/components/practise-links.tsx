import { useState } from "react";
import { Button } from "@/components/ui/button";
import { chatLinks } from "@/lib/ask";
import { cn } from "@/lib/utils";

/** Takes the finished prompt, for example from `interviewPrompt`. */
export function PractiseLinks({ prompt, className }: { prompt: string; className?: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const copy = () => {
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(prompt))
      .then(() => setCopied("yes"), () => setCopied("no"));
  };
  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      {Object.entries(chatLinks(prompt)).map(([name, href]) => (
        <Button key={name} asChild variant="outline">
          <a href={href} target="_blank" rel="noopener noreferrer">Open in {name}<span className="sr-only"> (new tab)</span></a>
        </Button>
      ))}
      <Button variant="ghost" className="max-sm:px-0" onClick={copy}>Copy</Button>
      <span aria-live="polite" className="type-label text-muted-foreground">
        {copied === "yes" ? <span className="animate-quick">Copied.</span> : copied === "no" ? "Your browser did not allow the copy. Use one of the links instead." : ""}
      </span>
    </div>
  );
}
