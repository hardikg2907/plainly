import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_COUNT, QUESTION_COUNT } from "./pack.data";

type PackData = { url: string; name: string; files: { name: string; text: string }[] };

export const PACK_URL = "/takehome/help-centre-pack.zip";
const HELP: PackData = {
  url: PACK_URL, name: "the pack",
  files: [
    { name: "help-centre/", text: `${PAGE_COUNT} short help pages in Markdown.` },
    { name: "questions.json", text: `${QUESTION_COUNT} questions, each with the page that answers it.` },
    { name: "check.py", text: "Scores your search. It needs Python and no packages." },
  ],
};
const TEXT: PackData = {
  url: "/data/tiny_text.json", name: "the text",
  files: [
    { name: "pages, lessons", text: "The training text: help pages and lessons, as token IDs." },
    { name: "kept_lesson, kept_pages", text: "The text that was kept aside. Never train on it. Our example measures its loss on kept_lesson." },
    { name: "vocab, merges", text: "Our tokenizer. Join the tokens that the IDs name, and you have the text. Losses compare only with the same tokens." },
  ],
};
export const PACKS: Record<string, PackData | undefined> = { "help-centre": HELP, "prove-it": HELP, "tiny-lm": TEXT };

export function Pack({ data }: { data: PackData }) {
  return (
    <div className="rounded-[0.625rem] border bg-panel px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="type-section">The data you need</h2>
        <Button asChild variant="outline"><a href={data.url} download><DownloadIcon aria-hidden="true" />Download {data.name}</a></Button>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
        {data.files.map((f) => (
          <div key={f.name} className="contents">
            <dt className="font-mono text-sm leading-6 max-sm:mt-2">{f.name}</dt>
            <dd className="text-muted-foreground">{f.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
