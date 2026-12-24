import { useDeferredValue, useEffect, useState } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { WORDS } from "@/content/words";
import { cn } from "@/lib/utils";
import { arrive } from "@/search/arrive";
import { FIRST_LESSON } from "@/search/first-lesson";
import { find, toDocs } from "@/search/match";

const SORTED = [...WORDS].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
const DOCS = toDocs(SORTED.map((w) => ({ id: w.id, group: "Words", title: w.name, detail: w.text, also: w.id, to: "" })));

export default function Words({ id }: { id: string }) {
  const [filter, setFilter] = useState("");
  const query = useDeferredValue(filter).trim();
  const hits = query ? new Set(find(DOCS, query).map((r) => r.entry.id)) : null;
  const shown = hits ? SORTED.filter((w) => hits.has(w.id)) : SORTED;

  useEffect(() => {
    if (!id) return;
    // The app scrolls every new page to the top first, so this waits one frame.
    const frame = requestAnimationFrame(arrive);
    return () => cancelAnimationFrame(frame);
  }, [id]);

  return (
    <Page wide title="Words" intro="Every term that the lessons use, in plain words.">
      <div className="max-w-md">
        <label htmlFor="word-filter" className="text-[14px] text-muted-foreground">Find a word</label>
        <input id="word-filter" type="search" placeholder="Type a word, such as token" className="field [&::-webkit-search-cancel-button]:hidden" autoComplete="off" maxLength={100} value={filter} onChange={(e) => setFilter(e.target.value)} />
        <p role="status" className="mt-2 text-[14px] text-muted-foreground">{hits ? `${shown.length} of ${WORDS.length} words` : `${WORDS.length} words`}</p>
      </div>
      {shown.length ? (
        <ul className="border-t">
          {shown.map((w) => {
            const lesson = FIRST_LESSON.get(w.id);
            const here = w.id === id;
            return (
              <li key={w.id} className={cn("grid gap-x-8 gap-y-1 border-b py-5 min-[900px]:grid-cols-[15rem_1fr]", here && "-mx-4 rounded-[10px] bg-muted px-4")}>
                <h2 tabIndex={-1} data-arrive={here ? "" : undefined} className="font-serif text-[21px] leading-snug font-semibold">{w.name}</h2>
                <div>
                  <p className="prose-teach">{w.text}</p>
                  {lesson ? <p className="mt-1 text-[14px] text-muted-foreground">First used in <Link to={`/lesson/${lesson.id}`} className="underline underline-offset-4 hover:text-foreground">{lesson.title}</Link></p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div>
          <p className="prose-teach">No word matches “{query}”.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setFilter(""); document.getElementById("word-filter")?.focus(); }}>Show all words</Button>
        </div>
      )}
    </Page>
  );
}
