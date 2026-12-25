import { useDeferredValue, useRef, useState } from "react";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { get } from "@/lib/store";
import { works } from "./actions";
import { DOCS, startingPoints } from "./entries";
import { KindIcon } from "./kind-icon";
import { type Entry, find, grouped } from "./match";

const Key = ({ children }: { children: string }) => <kbd className="rounded border border-control-border px-1.5 font-sans font-medium text-foreground">{children}</kbd>;

export default function SearchPanel({ onGo }: { onGo: (entry: Entry) => void }) {
  const [text, setText] = useState("");
  const query = useDeferredValue(text).trim();
  const [picked, setPicked] = useState({ query: "", id: "" });
  const list = useRef<HTMLDivElement>(null);

  const groups = query ? grouped(find(DOCS, query).filter((r) => works(r.entry))) : startingPoints(get());
  const shown = groups.flatMap((g) => g.entries);
  // A new search always starts at its best result, never at a row left over from the last one.
  const selected = picked.query === query && shown.some((e) => e.id === picked.id) ? picked.id : (shown[0]?.id ?? "");

  return (
    <Command label="Search" shouldFilter={false} loop value={selected} onValueChange={(id) => setPicked({ query, id })} className="max-h-[min(35rem,calc(100dvh-2rem))]">
      <CommandInput autoFocus placeholder="Search lessons, words and actions" maxLength={100} value={text} onValueChange={(v) => { setText(v); if (list.current) list.current.scrollTop = 0; }} />
      <CommandList ref={list} label="Results">
        {groups.map((g) => (
          <CommandGroup key={g.name} heading={g.name}>
            {g.entries.map((e) => (
              <CommandItem key={e.id} value={e.id} onSelect={() => onGo(e)} className="flex gap-3.5">
                <KindIcon entry={e} />
                <span className="min-w-0"><span className="type-row block">{e.title}</span><span className="type-label block text-muted-foreground">{e.detail}</span></span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        {query && !shown.length ? (
          <div className="px-5 py-8">
            <p className="type-row">Nothing matches “{query}”.</p>
            <p className="mt-1 text-muted-foreground">Try one word, such as “chunk”, “recall” or “cost”.</p>
          </div>
        ) : null}
      </CommandList>
      <p role="status" className="sr-only">{query ? `${shown.length} ${shown.length === 1 ? "result" : "results"}` : ""}</p>
      <p aria-hidden="true" className="hidden shrink-0 gap-5 border-t px-5 py-3 type-small text-muted-foreground sm:flex">
        <span><Key>↑</Key> <Key>↓</Key> move</span><span><Key>Enter</Key> open</span><span><Key>Esc</Key> close</span>
      </p>
    </Command>
  );
}
