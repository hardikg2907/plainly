import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function Copy({ text, name }: { text: string; name: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const copy = () => { Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => setCopied("yes"), () => setCopied("no")); };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button variant="outline" size="sm" onClick={copy}>{copied === "yes" ? <CheckIcon /> : <CopyIcon />}Copy {name}</Button>
      <span aria-live="polite" className="type-label text-muted-foreground">{copied === "yes" ? "Copied." : copied === "no" ? "Your browser did not allow the copy. Select the text instead." : ""}</span>
    </div>
  );
}
