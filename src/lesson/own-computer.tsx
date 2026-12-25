import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react";
import { useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import type { OwnComputer as Own } from "@/content/types";
import Code, { python } from "./panels/code";
import { Closed, Outside } from "./what-you-have";

function Copy({ text, name }: { text: string; name: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const copy = () => { Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => setCopied("yes"), () => setCopied("no")); };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button variant="outline" size="sm" onClick={copy}>{copied === "yes" ? <CheckIcon /> : <CopyIcon />}Copy {name}</Button>
      <span aria-live="polite" className="type-label text-muted-foreground">{copied === "yes" ? "Copied." : copied === "no" ? "Your browser did not allow the copy. Select the text instead." : ""}</span>
    </div>
  );
}

/** The same code with the real tools. It is closed, because nobody needs it to go on. */
export const OwnComputer = ({ own }: { own: Own }) => (
  <div className="border-t">
    <Closed title="Run it on your own computer">
      <p className="text-[1.0625rem] leading-normal text-pretty"><RichText text={own.say} /></p>
      <ol className="mt-5 flex flex-col gap-6">
        {own.steps.map((s, i) => (
          <li key={s.say} className="grid grid-cols-[1.5rem_minmax(0,1fr)] text-[1.0625rem] leading-normal">
            <span aria-hidden="true" className="font-semibold text-muted-foreground">{i + 1}</span>
            <div className="flex flex-col gap-2.5">
              <p className="text-pretty"><RichText text={s.say} /></p>
              {s.links ? (
                <p className="flex flex-wrap gap-x-5 gap-y-1">
                  {s.links.map((l) => l.url.startsWith("/") ? <a key={l.url} href={l.url} download className="font-medium text-primary-ink underline underline-offset-4 hover:text-foreground"><DownloadIcon aria-hidden="true" className="mr-1.5 inline size-4 align-[-0.125rem]" />{l.title}</a> : <Outside key={l.url} url={l.url}>{l.title}</Outside>)}
                </p>
              ) : null}
              {s.code?.python ? <><Copy text={s.code.text} name={s.code.name} /><Closed title="Read the code" quiet><Code p="code" text={s.code.text.trimEnd()} paint={python} /></Closed></> : s.code ? <><Code p="code" text={s.code.text} /><Copy text={s.code.text} name={s.code.name} /></> : null}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-[1.0625rem] leading-normal text-pretty"><RichText text={own.then} /></p>
    </Closed>
  </div>
);
