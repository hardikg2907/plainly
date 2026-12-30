import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_COUNT, QUESTION_COUNT } from "./pack.data";

type PackData = { url: string; name: string; title: string; files: { name: string; text: string }[] };

export const PACK_URL = "/takehome/help-centre-pack.zip";
const HELP: PackData = {
  url: PACK_URL, name: "the pack", title: "The data you need",
  files: [
    { name: "help-centre/", text: `${PAGE_COUNT} short help pages in Markdown.` },
    { name: "questions.json", text: `${QUESTION_COUNT} questions, each with the page that answers it.` },
    { name: "check.py", text: "Scores your search. It needs Python and no packages." },
  ],
};
const TEXT: PackData = {
  url: "/data/tiny_text.json", name: "the text", title: "The data you need",
  files: [
    { name: "pages, lessons", text: "The training text: help pages and lessons, as token IDs." },
    { name: "kept_lesson, kept_pages", text: "The text that was kept aside. Never train on it. Our example measures its loss on kept_lesson." },
    { name: "vocab, merges", text: "Our tokenizer. Join the tokens that the IDs name, and you have the text. Losses compare only with the same tokens." },
  ],
};
const BROKEN: PackData = {
  url: "/takehome/broken-call.zip", name: "the program", title: "The program you repair",
  files: [
    { name: "app.py", text: "The broken program. You change this one." },
    { name: "check.py", text: "Puts it into thirteen situations, and says which ones it survives." },
    { name: "pretend.py", text: "The model, the payment service and the shop, all pretend." },
    { name: "own_model.py", text: "Connects your program to a model in Ollama." },
    { name: "README.md", text: "How to run it, and what the check calls." },
  ],
};
const EVAL: PackData = {
  url: "/takehome/trusted-eval.zip", name: "the pack", title: "The data you need",
  files: [
    { name: "README.md", text: "The task, the steps, and what the check does not see." },
    { name: "replies.json, pages/", text: "127 replies of a support assistant, and their help pages." },
    { name: "rules.md", text: "Your rules. Write them first." },
    { name: "label.py", text: "Shows one reply at a time, and saves your label." },
    { name: "split.py", text: "Makes the two parts, one to shape the judge and one to measure it." },
    { name: "judge.py", text: "Asks a model in Ollama, or takes our recorded verdicts." },
    { name: "check.py", text: "Calculates everything again, and says what is missing." },
    { name: "limits.json, report.json", text: "Your limits, and your result." },
    { name: "common.py", text: "What the programs share." },
    { name: "recorded.json, our-grades.json", text: "Our verdicts and grades. Open them only after you labelled." },
  ],
};
const LIMITS: PackData = {
  url: "/takehome/agent-limits.zip", name: "the pack", title: "The shop, and the agent you write",
  files: [
    { name: "README.md", text: "The task, the rules of the shop, the steps, and what the check does not see." },
    { name: "agent.py", text: "Your agent. Each empty function has one line that says what it does." },
    { name: "my_checks.py", text: "Your three checks of the shop after a run." },
    { name: "check.py", text: "Puts your agent into 18 situations, and tests your checks." },
    { name: "given.py", text: "The payments, the emails and the model, all pretend." },
    { name: "shop.json, pages/", text: "17 orders of 7 customers, and 8 help pages." },
    { name: "real.py", text: "Runs your agent with a model in Ollama." },
  ],
};
export const PACKS: Record<string, PackData | undefined> = { "help-centre": HELP, "prove-it": HELP, "tiny-lm": TEXT, "broken-call": BROKEN, "trusted-eval": EVAL, "agent-limits": LIMITS };

export function Pack({ data }: { data: PackData }) {
  return (
    <div className="rounded-[0.625rem] border bg-panel px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="type-section">{data.title}</h2>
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
