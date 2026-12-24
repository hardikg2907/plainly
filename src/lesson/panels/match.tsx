import type { Panel } from "@/content/types";
import { data, titleOf, tokens } from "@/lib/search";
import { Label, marked, sections } from "./parts";

export default function Match({ q, pages }: Extract<Panel, { p: "match" }>) {
  const question = data.questions[q]!.question;
  // Only words that keyword search uses; it drops the very common ones.
  const words = question.split(/\s+/).map((w) => w.replace(/[^\w-]/g, "")).filter((w) => tokens(w).length);
  return (
    <div className="flex flex-col gap-3">
      <p><span className="text-[14px] text-muted-foreground">Words that search looks for: </span><b>{words.join(", ")}</b></p>
      <div className="grid gap-3 sm:grid-cols-2">
        {pages.map((id) => {
          const body = data.pages.find((p) => p.id === id)!.body;
          const inPage = tokens(`${titleOf[id]} ${body}`);
          const count = (w: string) => inPage.filter((t) => t === tokens(w)[0]).length;
          const found = words.filter((w) => count(w) > 0);
          // The page may use another form of the word, such as "parcels".
          const forms = body.match(/[A-Za-z0-9-]+/g)!.filter((f) => words.some((w) => tokens(f)[0] === tokens(w)[0]));
          return (
            <section key={id} className="rounded-[10px] border bg-card p-3">
              <h3 className="font-semibold">{titleOf[id]}</h3>
              <p className="mt-1 text-[14px]">{found.length ? found.map((w) => `“${w}” ${count(w)} ${count(w) === 1 ? "time" : "times"}`).join(", ") : "✕ None of the words"}</p>
              <div className="mt-2 flex flex-col gap-1.5 border-t pt-2 font-serif text-[14.5px] leading-snug">
                {sections(body).map((s) => <p key={s.head}>{marked(s.text, [...new Set(forms)])}</p>)}
              </div>
            </section>
          );
        })}
      </div>
      <Label>This search compares words. It knows nothing about their meaning.</Label>
    </div>
  );
}
