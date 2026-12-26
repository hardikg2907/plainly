import { ArrowDownIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { BRASS, BUILD, EARBUDS, GROUPS, NEPAL, PAGES, PULLED, REWRITE, SHORT } from "./chat.data";
import { Ask, Frame, Mark, nameOf, Note, Paper, range, Reply, Say, Ticks, Title, wait } from "./shapes";

const { pairs, topic } = GROUPS;

/** A chat: the customer at the left, the assistant at the right. The last message is the one that the search gets. With `customer`, all messages are theirs. */
const Chat = ({ messages, last, ms = 0, customer = false }: { messages: string[]; last?: ReactNode; ms?: number; customer?: boolean }) => (
  <div className="flex flex-col gap-[0.5em] max-[899px]:gap-[0.3em]">
    {messages.map((m, i) => {
      const end = i === messages.length - 1, reply = i % 2 === 1 && !customer;
      return (
        <div key={m} className={cn("sc-in", reply && "self-end pl-[2em] text-muted-foreground")} style={wait(ms + i * 180)}>
          {reply ? <Reply>{m}</Reply> : <Ask className={cn(end && last !== undefined && "border-2 border-foreground")}>{end && last !== undefined ? last : m}</Ask>}
        </div>
      );
    })}
  </div>
);

const Down = ({ ms }: { ms: number }) => <ArrowDownIcon aria-hidden="true" className="sc-fade mx-auto size-[1.4em] text-muted-foreground max-[899px]:size-[1.1em]" style={wait(ms)} />;

const CHATS = [{ name: "Chat 1: earbuds", ...EARBUDS }, { name: "Chat 2: an RX-7 order", ...BUILD }];

const Count = ({ label, n, of, ms = 0 }: { label: string; n: number; of: number; ms?: number }) => (
  <section className="sc-in" style={wait(ms)}>
    <p className="mb-[0.5em] flex flex-wrap items-baseline justify-between gap-x-[1em]"><b className="font-semibold">{label}</b><span>{n} of {of}</span></p>
    <Ticks columns={8} ms={ms} list={range(of).map((i) => i < n)} />
  </section>
);

export function Twins({ at }: { at: number }) {
  // A phone has no room for two whole chats side by side, so each one keeps its first and last message.
  const stacked = useMedia(STACKED);
  if (at < 2) return (
    <div className={cn("mx-auto grid items-start gap-[1.4em] max-[899px]:gap-[0.9em]", at ? "@lg:grid-cols-2" : "max-w-[30em]")}>
      {CHATS.slice(0, at + 1).map((c, n) => (
        <section key={c.name} data-flip={`chat-${n}`}>
          <Note className="mb-[0.4em]">{c.name}</Note>
          <Chat customer={at > 0 && stacked} messages={at && stacked ? [c.messages[0]!, c.messages[2]!] : c.messages} last={<Mark>{c.messages[2]}</Mark>} />
        </section>
      ))}
    </div>
  );
  if (at === 2) return (
    <div className="mx-auto flex max-w-[34em] flex-col gap-[0.6em] max-[899px]:gap-[0.3em]">
      <div className="grid grid-cols-2 gap-[1em]">
        {CHATS.map((c) => <div key={c.name}><Note className="mb-[0.3em]">{c.name}</Note><Ask>{SHORT}</Ask></div>)}
      </div>
      <Down ms={300} />
      <p className="sc-in mx-auto w-fit rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1.4em] py-[0.45em] font-semibold" style={wait(400)}>Search</p>
      <Down ms={600} />
      <div className="sc-in flex items-center justify-between gap-[1em] rounded-lg border-2 border-dashed border-foreground px-[0.9em] py-[0.55em]" style={wait(700)}>
        <b className="font-semibold">Rank 1</b><span>room for one page</span>
      </div>
      <div className="grid grid-cols-2 gap-[1em]">
        {CHATS.map((c, n) => <div key={c.name} className="sc-in" style={wait(950 + n * 250)}><Paper tag={`Chat ${n + 1} needs`} title={nameOf(c.page)} className="h-full" /></div>)}
      </div>
    </div>
  );
  if (at < 5) return (
    <div className="mx-auto flex max-w-[30em] flex-col gap-[1.4em] max-[899px]:gap-[0.9em]">
      <Title>Vector search, last message as the query</Title>
      <Count label="At rank 1" n={pairs.meaning.last.first} of={pairs.n} ms={at === 3 ? 100 : -2000} />
      {/* Its room is there from the start, so the first row stands still. */}
      <div className="min-h-[6em]">{at === 4 ? <div data-now><Count label="In the top 3" n={pairs.meaning.last.three} of={pairs.n} ms={200} /></div> : null}</div>
    </div>
  );
  return (
    <div className="mx-auto flex max-w-[28em] flex-col gap-[1.2em]">
      <Ask><span>And for the <Mark>brass</Mark> one?</span></Ask>
      <div className="sc-in" style={wait(350)}>
        <Paper tag="Help page" title={nameOf(BRASS.page)}>{marked(BRASS.line, "brass")}</Paper>
      </div>
      <p><Say tone="ok" ms={750}>Rank 1</Say></p>
    </div>
  );
}

const marked = (text: string, word: string) => text.split(new RegExp(`(\\b${word}\\b)`, "i")).map((part, i) => (i % 2 ? <Mark key={i}>{part}</Mark> : part));

export function History({ at }: { at: number }) {
  if (at < 2) {
    const messages = at ? NEPAL : EARBUDS.messages;
    return (
      <div className="mx-auto flex max-w-[30em] flex-col gap-[0.9em] max-[899px]:gap-[0.5em]">
        <div className="rounded-xl border-2 border-dashed border-muted-foreground p-[0.8em] max-[899px]:p-[0.6em]">
          <p className="mb-[0.5em] font-semibold">The query: the whole chat</p>
          <Chat key={at} messages={messages} last={at ? <span>Do you ship to <Mark>Nepal</Mark>?</span> : undefined} />
        </div>
        {at ? null : <Count label="Right page at rank 1" n={pairs.meaning.whole.first} of={pairs.n} ms={600} />}
      </div>
    );
  }
  return (
    <div className="mx-auto grid max-w-[36em] items-start gap-[0.9em] @lg:grid-cols-2 max-[899px]:gap-[0.35em]">
      {([["countries", PAGES.countries], ["sku-4417", PAGES.lamp]] as const).map(([id, body], n) => (
        <div key={id} className="sc-in" style={wait(n * 350)}>
          <Paper title={nameOf(id)}>
            <p className="text-[max(var(--smallest),0.94em)] max-[899px]:leading-snug">{n ? body : marked(body, "Nepal")}</p>
            <p className="mt-[0.6em] border-t pt-[0.4em] font-semibold max-[899px]:mt-[0.3em] max-[899px]:pt-[0.2em]">Words of the chat: {n ? "?" : 1}</p>
          </Paper>
        </div>
      ))}
    </div>
  );
}

const Model = ({ children }: { children: ReactNode }) => (
  <div className="sc-in" style={wait(600)}><Frame id="model" className="bg-card">{children}</Frame></div>
);

const WAYS = [["Last message", "last"], ["Whole chat", "whole"], ["Rewrite", "rewrite"]] as const;
const SETS = [["Paired chats", pairs], ["Change of topic", topic]] as const;
const Table = ({ hybrid, top }: { hybrid?: boolean; top?: boolean }) => (
  <div className="mx-auto max-w-[36em]">
    <Title>{hybrid ? "Hybrid" : "Vector"} search: right page {top ? "in the top 3" : "at rank 1"}</Title>
    <table className="w-full text-left">
      <thead>
        <tr className="border-b-[1.5px] border-muted-foreground">
          <th className="py-[0.5em] pr-[0.6em] font-semibold">The query</th>
          {SETS.map(([name, g]) => <th key={name} className="py-[0.5em] pr-[0.6em] font-semibold">{name}<span className="block font-normal text-muted-foreground">of {g.n}</span></th>)}
        </tr>
      </thead>
      <tbody>
        {WAYS.map(([name, way], i) => (
          <tr key={way} className="sc-in border-b" style={wait(i * 250)}>
            <th scope="row" className="py-[0.6em] pr-[0.6em] font-medium">{name}</th>
            {SETS.map(([set, g]) => {
              const n = g[hybrid ? "joined" : "meaning"][way][top ? "three" : "first"], bad = n < g.n / 2;
              return (
                <td key={set} className="py-[0.4em] pr-[0.6em]">
                  <span className={cn("inline-flex items-center gap-[0.35em] rounded-md border px-[0.6em] py-[0.15em] max-[899px]:flex-col max-[899px]:gap-0 max-[899px]:px-[0.3em]", bad ? "border-bad bg-bad-soft font-semibold text-bad" : "border-transparent")}>
                    {bad ? <span className="flex items-center gap-[0.25em] text-[0.85em]"><XIcon aria-hidden="true" strokeWidth={2.8} className="size-[1em]" />under half</span> : null}
                    <span className="text-[1.25em] tabular-nums">{n}</span>
                  </span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export function Standalone({ at }: { at: number }) {
  if (at === 0) return (
    <div className="mx-auto max-w-[28em]">
      <Title>Vector search, with the whole chat</Title>
      <ol className="flex flex-col gap-[0.5em]">
        {PULLED.top.map((id, i) => (
          <li key={id} className="sc-in flex items-baseline gap-[0.8em] rounded-lg border bg-card px-[0.9em] py-[0.55em]" style={wait(i * 200)}>
            <span className="text-muted-foreground tabular-nums">{i + 1}</span><span>{nameOf(id)}</span>
          </li>
        ))}
        <li aria-hidden="true" className="px-[0.9em] text-muted-foreground">…</li>
        <li className="sc-in flex flex-wrap items-baseline gap-x-[0.8em] rounded-lg border-2 border-foreground bg-card px-[0.9em] py-[0.55em]" style={wait(800)}>
          <span className="text-muted-foreground tabular-nums">{PULLED.rank}</span><b className="font-semibold">{nameOf(PULLED.page)}</b><Say tone="bad">Right page, only at rank {PULLED.rank}</Say>
        </li>
      </ol>
    </div>
  );
  if (at === 1) return (
    <div className="mx-auto flex max-w-[30em] flex-col gap-[1.4em] max-[899px]:gap-[0.9em]">
      <Title>Vector search, change of topic: rank 1</Title>
      <Count label="Whole chat" n={topic.meaning.whole.first} of={topic.n} />
      <Count label="Last message" n={topic.meaning.last.first} of={topic.n} ms={500} />
    </div>
  );
  if (at === 4) return <Table />;
  if (at === 6) return <Table hybrid />;
  if (at === 7) return <Table hybrid top />;
  if (at === 5) return (
    <div className="mx-auto max-w-[36em]">
      <Table />
      <p data-now className="sc-in mt-[1em] rounded-lg border-2 border-dashed border-foreground px-[0.9em] py-[0.55em] font-medium" style={wait(900)}>Mix of these two kinds in your real chats: ?</p>
    </div>
  );
  const real = at === 3;
  return (
    <div className="mx-auto flex max-w-[30em] flex-col gap-[0.5em] max-[899px]:gap-[0.3em]">
      <Chat messages={EARBUDS.messages} />
      <Down ms={400} />
      <Model>
        {real ? <Reply className="sc-in border-2 border-foreground font-medium">{REWRITE}</Reply>
          : <p className="rounded-xl border-2 border-dashed border-foreground px-[0.9em] py-[0.55em] font-medium">One question that makes sense alone</p>}
      </Model>
      {real ? (
        <div className="sc-in mt-[0.6em] flex flex-wrap items-center gap-x-[0.9em] gap-y-[0.3em]" style={wait(1100)}>
          <Ask>{NEPAL[2]}</Ask><Say tone="ok">stays as it is</Say>
        </div>
      ) : null}
    </div>
  );
}
