import { useDeferredValue, useEffect, useState } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { LESSON_LIST } from "@/content/outline";
import { WORDS } from "@/content/words";
import { cameBack } from "@/lib/router";
import { cn } from "@/lib/utils";
import { arrive } from "@/search/arrive";
import { FIRST_LESSON } from "@/search/first-lesson.data";
import { find, toDocs } from "@/search/match";

const SORTED = [...WORDS].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
const DOCS = toDocs(SORTED.map((w) => ({ id: w.id, group: "Words", title: w.name, detail: w.text, also: w.id, to: "" })));

export default function Words({ id }: { id: string }) {
  const [filter, setFilter] = useState("");
  const query = useDeferredValue(filter).trim();
  const hits = query ? new Set(find(DOCS, query).map((r) => r.entry.id)) : null;
  const shown = hits ? SORTED.filter((w) => hits.has(w.id)) : SORTED;

  useEffect(() => {
    if (!id || cameBack()) return;
    // The app scrolls every new page to the top first, so this waits one frame.
    const frame = requestAnimationFrame(arrive);
    return () => cancelAnimationFrame(frame);
  }, [id]);

  return (
    <Page wide title="Words" intro="Every term that the lessons use, in plain words." className="[&>div:last-child]:gap-5">
      <div className="max-w-md">
        <label htmlFor="word-filter" className="type-label mb-1.5 block font-medium">Find a word</label>
        <input id="word-filter" type="search" placeholder="Type a word, such as token" className="field [&::-webkit-search-cancel-button]:hidden" autoComplete="off" maxLength={100} value={filter} onChange={(e) => setFilter(e.target.value)} />
        <p role="status" className="type-label mt-2 text-muted-foreground">{hits ? `${shown.length} of ${WORDS.length} words` : `${WORDS.length} words`}</p>
      </div>
      {shown.length ? (
        <ul className="divide-y overflow-hidden rounded-[0.625rem] border">
          {shown.map((w) => {
            const lesson = LESSON_LIST.find((l) => l.id === FIRST_LESSON[w.id]);
            const here = w.id === id;
            return (
              <li key={w.id} className={cn("grid gap-x-8 gap-y-1 px-4 py-4 min-[900px]:grid-cols-[14rem_minmax(0,1fr)_15rem] min-[900px]:px-5", here && "bg-primary-soft")}>
                <h2 tabIndex={-1} data-arrive={here ? "" : undefined} className="type-row">{w.name}</h2>
                <p className="max-w-[65ch] text-[1.0625rem] leading-normal">{w.text}</p>
                {lesson ? <p className="type-label min-[900px]:text-right"><span className="sr-only">First used in </span><Link to={`/lesson/${lesson.id}`} className="font-medium text-primary-ink underline-offset-4 hover:underline">{lesson.title}</Link></p> : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <div>
          <p className="type-row">No word matches “{query}”.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setFilter(""); document.getElementById("word-filter")?.focus(); }}>Show all words</Button>
        </div>
      )}
    </Page>
  );
}
