import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { data } from "@/lib/search";

export const PACK_FOR = new Set(["help-centre", "prove-it"]);
export const PACK_URL = "/takehome/help-centre-pack.zip";

const FILES = [
  { name: "help-centre/", text: `${data.pages.length} short help pages in Markdown. The shop is invented.` },
  { name: "questions.json", text: `${data.questions.length} questions, each with the page that answers it.` },
  { name: "check.py", text: "Scores your search. It needs Python and no packages." },
];

export function Pack() {
  return (
    <div className="rounded-[10px] border bg-card px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="font-serif text-[22px] font-medium">The data you need</h2>
        <Button asChild variant="outline"><a href={PACK_URL} download><DownloadIcon aria-hidden="true" />Download the pack</a></Button>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
        {FILES.map((f) => (
          <div key={f.name} className="contents">
            <dt className="font-mono text-[14px] leading-6 max-sm:mt-2">{f.name}</dt>
            <dd className="text-muted-foreground">{f.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
