import { useDeferredValue, useEffect, useState } from "react";
import { Figure } from "@/components/figures";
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

/** Everything that starts with something else than a letter stands under "#". */
const letterOf = (name: string) => { const c = name[0]!.toUpperCase(); return /[A-Z]/.test(c) ? c : "#"; };
const LETTERS = [...new Set(SORTED.map((w) => letterOf(w.name)))];

export default function Words({ id }: { id: string }) {
  const [filter, setFilter] = useState("");
  const query = useDeferredValue(filter).trim();
  const hits = query ? new Set(find(DOCS, query).map((r) => r.entry.id)) : null;
  const shown = hits ? SORTED.filter((w) => hits.has(w.id)) : SORTED;

  const groups = LETTERS.map((letter) => ({ letter, words: shown.filter((w) => letterOf(w.name) === letter) })).filter((g) => g.words.length);
  const jump = (letter: string) => { const h = document.getElementById(`letter-${letter}`); h?.scrollIntoView({ block: "start" }); h?.focus({ preventScroll: true }); };

  useEffect(() => {
    if (!id || cameBack()) return;
    // The app scrolls every new page to the top first, so this waits one frame.
    const frame = requestAnimationFrame(arrive);
    return () => cancelAnimationFrame(frame);
  }, [id]);

  return (
    <Page wide title="Words" intro="Every term that the lessons use, in plain words." className="[&>div:last-child]:gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <div className="w-full max-w-md">
          <label htmlFor="word-filter" className="type-label mb-1.5 block font-medium">Find a word</label>
          <input id="word-filter" type="search" placeholder="Type a word, such as token" className="field [&::-webkit-search-cancel-button]:hidden" autoComplete="off" maxLength={100} value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <p role="status" className="type-label text-muted-foreground">{hits ? `${shown.length} of ${WORDS.length} words` : `${WORDS.length} words`}</p>
      </div>
      <nav aria-label="Letters" className="sticky top-0 z-10 -mx-2 flex flex-wrap border-b bg-background px-2 py-2 max-[899px]:static">
        {LETTERS.map((letter) => <button key={letter} type="button" disabled={!groups.some((g) => g.letter === letter)} onClick={() => jump(letter)} className="press type-row grid size-9 place-items-center rounded-md text-primary-ink hover:bg-primary-soft disabled:text-muted-foreground disabled:opacity-50">{letter}</button>)}
      </nav>
      {shown.length ? (
        <div className="flex flex-col">
          {groups.map(({ letter, words }) => (
            <section key={letter} aria-labelledby={`letter-${letter}`} className="grid gap-x-8 border-b py-6 last:border-b-0 min-[900px]:grid-cols-[4rem_minmax(0,1fr)]">
              <h2 id={`letter-${letter}`} tabIndex={-1} style={{ scrollMarginTop: "5rem" }} className="text-[2.75rem] leading-none font-bold tracking-[-0.028em] text-primary-ink outline-none max-[899px]:mb-3 min-[900px]:sticky min-[900px]:top-20 min-[900px]:self-start">{letter}</h2>
              <ul className="flex flex-col gap-1">
                {words.map((w) => {
                  const lesson = LESSON_LIST.find((l) => l.id === FIRST_LESSON[w.id]);
                  const here = w.id === id;
                  return (
                    <li key={w.id} className={cn("on-paper grid items-start gap-x-8 gap-y-1 rounded-lg px-3 py-3 min-[1100px]:grid-cols-[minmax(0,1fr)_15.5rem]", here && "bg-primary-soft")}>
                      <div>
                        <h3 tabIndex={-1} data-arrive={here ? "" : undefined} className="text-[1.1875rem] leading-snug font-semibold tracking-[-0.01em]">{w.name}</h3>
                        <p className="mt-1 max-w-[65ch] text-[1.0625rem] leading-normal">{w.text}</p>
                      </div>
                      {lesson ? <Link to={`/lesson/${lesson.id}`} className="press type-label group flex items-center gap-3 rounded-lg py-1 font-medium text-primary-ink"><Figure lesson={lesson.id} className="size-10 shrink-0 text-foreground" /><span className="group-hover:underline"><span className="sr-only">First used in </span>{lesson.title}</span></Link> : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div>
          <p className="type-row">No word matches “{query}”.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setFilter(""); document.getElementById("word-filter")?.focus(); }}>Show all words</Button>
        </div>
      )}
    </Page>
  );
}
