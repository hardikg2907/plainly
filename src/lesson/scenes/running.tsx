import { ArrowDownIcon, ArrowRightIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ANSWER, PROMPT, atEnd, atStart, fresh, long, same, short, speedUp, without, withCache } from "./running.data";
import { Bars, Frame, now, Title, wait } from "./shapes";
import { count, Down, Row, Tok, WIDE } from "./tokens";

export const Box = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("mx-auto flex flex-col gap-[0.9em] max-[899px]:gap-[0.6em]", WIDE, className)}>{children}</div>;
export const Label = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("t-small text-center text-muted-foreground", className)}>{children}</p>;
export const Cardlet = ({ children, className, ms, on }: { children: ReactNode; className?: string; ms?: number; on?: boolean }) => (
  <div className={cn("rounded-lg border bg-card px-[0.7em] py-[0.4em]", on && "border-[1.5px] border-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>
);
export const Arrow = ({ className }: { className?: string }) => <ArrowRightIcon aria-hidden="true" className={cn("size-[1.2em] shrink-0 text-muted-foreground", className)} />;

/** The layers of the model. The model has this form in every picture of the lesson. */
export const Model = ({ children, className, name }: { children?: ReactNode; className?: string; name?: string }) => (
  <Frame id="model" name={name} className={cn("!py-[0.4em] text-center [&>p]:mb-[0.3em] [&>p]:justify-center", className)}>
    <span aria-hidden="true" className="flex flex-col gap-[0.22em]">{[0, 1, 2].map((i) => <i key={i} className="block h-[0.3em] rounded-full bg-track" />)}</span>
    <p className="t-small mt-[0.25em] text-muted-foreground">all layers</p>
    {children}
  </Frame>
);

/** Two requests on the same time scale: the longer wait is the whole width of the bar part. The token marks after it are enlarged. */
const LINES = [{ name: "First request", r: short }, { name: "Second request", r: long }] as const;
const Times = ({ at }: { at: number }) => (
  <Box className="max-w-[26em]">
    {LINES.map(({ name, r }, i) => {
      const share = (r.start / long.start) * 58;
      const first = `${r.start.toFixed(i ? 1 : 2)} s`;
      return (
        <div key={name} {...now(at <= 2 || at === 8)}>
          <p className="flex flex-wrap items-baseline justify-between gap-x-[0.8em]">
            <b className="font-semibold">{name}</b>
            {at >= 2 && at !== 8 ? <span className="sc-fade t-small text-muted-foreground">prompt: {count(r.tokens)} tokens{i ? ", with help pages" : ""}</span> : null}
          </p>
          <div className="relative mt-[0.3em] h-[1.5em]">
            <span aria-hidden="true" className="sc-bar absolute top-[0.55em] left-0 h-[0.4em] rounded-[2px] bg-foreground/35" style={{ width: `${share}%` }} />
            <span aria-hidden="true" className="sc-in absolute top-[0.3em] size-[0.9em] -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${share}%`, ...wait(500) }} />
            {at >= 1 && at !== 8 ? (
              <span aria-hidden="true" className="absolute top-[0.3em] flex" style={{ left: `calc(${share}% + 0.9em)`, gap: `${r.each / 30}em` }}>
                {[0, 1, 2, 3, 4, 5].map((k) => <i key={k} className="sc-fade block h-[0.9em] w-[2px] bg-foreground" style={wait(100 + k * 90)} />)}
              </span>
            ) : null}
          </div>
          <p className="t-small flex justify-between gap-[0.6em] text-muted-foreground">
            <span style={{ paddingLeft: i ? `calc(${share}% - 4em)` : 0 }}>first token: <b className="font-semibold text-foreground tabular-nums">{first}</b></span>
            {at === 1 ? <span className="sc-fade whitespace-nowrap">then every {r.each.toFixed(0)} ms</span> : null}
          </p>
          {at === 8 ? (
            <div className="sc-fade mt-[0.2em]" style={{ width: `max(${share}%, 3.2em)` }}>
              <span aria-hidden="true" className="block h-[0.45em] border-x-[1.5px] border-b-[1.5px] border-foreground" />
              <span className="block text-center font-semibold">TTFT</span>
            </div>
          ) : null}
        </div>
      );
    })}
    {at >= 1 && at !== 8 ? <Label>One mark is one token</Label> : null}
  </Box>
);

const PROMPT_WORDS = ["Where", "is", "my", "lamp", "?"];
const Toks = ({ list, on, ms = 0 }: { list: string[]; on?: boolean; ms?: number }) => (
  <Row className="gap-[0.25em]">{list.map((t, i) => <span key={i} className="sc-in" style={wait(ms + i * 70)}><Tok t={t} on={on} /></span>)}</Row>
);
/** One way of tokens through the layers. */
const Pass = ({ tokens, out, label, model }: { tokens: string[]; out: string; label: ReactNode; model?: string }) => (
  <Box className="max-w-[20em] items-stretch text-center !gap-[0.45em]">
    <Title className="!mb-0">{label}</Title>
    <Toks list={tokens} />
    <Down />
    <Model name={model} />
    <Down />
    <Row><span className="sc-in" style={wait(600)}><Tok t={out} on /></span></Row>
  </Box>
);
const STEPS = [["Your", "lamp"], ["lamp", "will"], ["will", "be"]] as const;
const Small = ({ from, to, ms = 0 }: { from: ReactNode; to: ReactNode; ms?: number }) => (
  <div className="sc-in flex items-center justify-center gap-[0.5em]" style={wait(ms)}>
    <span className="min-w-[3.5em] text-right">{from}</span><Arrow />
    <Cardlet className="t-small">model</Cardlet><Arrow />
    <span className="min-w-[3.5em]">{to}</span>
  </div>
);

export function RunningWait({ at }: { at: number }) {
  if (at <= 2 || at === 8) return <Times at={at} />;
  if (at === 3) return <Pass label="One forward pass" tokens={["Your", "lamp", "will"]} out="be" />;
  if (at === 4) return <Pass label="Inference: using the trained model" tokens={["Your", "lamp", "will"]} out="be" />;
  if (at === 5) return <Pass label="Prefill: the whole prompt" tokens={PROMPT_WORDS} out="Your" />;
  if (at === 6) return (
    <Box className="max-w-[22em]">
      <Title className="!mb-0 text-center">Decode: one pass for each token</Title>
      {STEPS.map(([a, b], i) => <Small key={a} from={<Tok t={a} />} to={<Tok t={b} on />} ms={i * 450} />)}
      <Label>“Your” came out of the prefill</Label>
    </Box>
  );
  if (at === 7) return (
    <Box className="max-w-[26em] text-center">
      <Title className="!mb-0">Two meanings of “decode”</Title>
      <Cardlet ms={0}><p className="font-semibold">token IDs <Arrow className="inline" /> text</p><Label>in a tokenizer</Label></Cardlet>
      <Cardlet ms={300} on><p className="font-semibold">one forward pass for each new token</p><Label>in inference</Label></Cardlet>
    </Box>
  );
  return (
    <Box className="max-w-[26em]">
      <Label>One request</Label>
      <div {...now(true)} className="flex flex-wrap items-stretch justify-center gap-[0.3em]">
        {["queue", "load", "prefill"].map((n, i) => <Cardlet key={n} ms={i * 150} className={cn(i < 2 && "border-dashed border-control-border")}>{n}</Cardlet>)}
        <Cardlet ms={600} className="border-dashed border-control-border">hidden tokens</Cardlet>
        <Cardlet ms={800} on><b className="font-semibold">first token you see</b></Cardlet>
      </div>
      <div className="sc-fade" style={wait(900)}>
        <span aria-hidden="true" className="block h-[0.5em] border-x-[1.5px] border-b-[1.5px] border-foreground" />
        <p className="text-center font-semibold">TTFT: all of this</p>
      </div>
    </Box>
  );
}

/** The store beside the layers. It has this form each time that it comes back. */
export const Store = ({ rows, fresh: added, className }: { rows: string[]; fresh?: boolean; className?: string }) => (
  <Frame name="KV cache" className={cn("!py-[0.4em] [&>p]:mb-[0.3em] [&>p]:justify-center", className)}>
    <div className="mx-auto grid w-fit grid-cols-[auto_auto_auto] items-center gap-x-[0.35em] gap-y-[0.2em] text-center">
      <span /><span className="t-small text-muted-foreground">key</span><span className="t-small text-muted-foreground">value</span>
      {rows.map((r, i) => (
        <Fragment key={r}>
          <span className={cn("pr-[0.2em] text-right font-medium", added && "sc-in")} style={wait(i * 150)}>{r}</span>
          {[0, 1].map((k) => <span key={k} aria-label="a list of numbers" className={cn("rounded border bg-card px-[0.5em] tracking-[0.15em] text-muted-foreground", added && "sc-in")} style={wait(i * 150)}>▮▮▮</span>)}
        </Fragment>
      ))}
    </div>
  </Frame>
);

/** Tokens through the layers in one pass, on a scale of the longest pass. Pale: they went through before. */
const PASSES = [["Pass 1", PROMPT], ["Pass 2", PROMPT + 1], ["Pass 3", PROMPT + 2], [`Pass ${ANSWER}`, PROMPT + ANSWER - 1]] as const;
const Passes = ({ pale }: { pale?: boolean }) => (
  <ul className="flex flex-col gap-[0.45em]">
    {PASSES.map(([name, n], i) => (
      <li key={name}>
        {i === 3 ? <p aria-hidden="true" className="pl-[5.5em] leading-none text-muted-foreground">⋮</p> : null}
        <div className="grid grid-cols-[5em_1fr_3.2em] items-center gap-[0.5em]">
          <span className="font-medium whitespace-nowrap">{name}</span>
          <span className="block h-[1.3em]">
            <span className="sc-bar flex h-full" style={{ width: `${(100 * n) / (PROMPT + ANSWER - 1)}%`, ...wait(i * 200) }}>
              <i className={cn("h-full flex-1 rounded-l-[2px]", pale && i ? "bg-foreground/15" : "bg-foreground/70")} />
              {pale && i ? <i className="h-full w-[3px] bg-foreground" /> : null}
            </span>
          </span>
          <b className="text-right font-semibold tabular-nums">{count(n)}</b>
        </div>
      </li>
    ))}
  </ul>
);
const Said = ["Your", "lamp", "will", "be", "shipped"];

export function RunningCache({ at }: { at: number }) {
  if (at === 0) return (
    <Box className="max-w-[24em] text-center">
      {[[Said.slice(0, 3), "be"], [Said.slice(0, 4), "shipped"]].map(([text, out], i) => (
        <div key={i} {...now(i === 1)} className="sc-in flex flex-col gap-[0.3em]" style={wait(i * 600)}>
          <Toks list={text as string[]} />
          <Down />
          <div className="flex items-center justify-center gap-[0.6em]"><Cardlet>all layers</Cardlet><Arrow /><Tok t={out as string} on /></div>
        </div>
      ))}
    </Box>
  );
  if (at === 1 || at === 2) return (
    <Box className="max-w-[24em]">
      <Title className="!mb-0">Tokens through the layers in each pass</Title>
      <Passes pale={at === 2} />
      {at === 2 ? (
        <>
          <Label>Pale: went through before. Dark edge: the one new token.</Label>
          <p {...now(true)} className="sc-in text-center font-semibold" style={wait(700)}>All {ANSWER} passes together: {count(without)} tokens</p>
        </>
      ) : null}
    </Box>
  );
  if (at === 3) return (
    <Box className="max-w-[26em] text-center">
      <Row className="gap-[0.3em]">
        {["Your", "lamp"].map((t) => <span key={t} className="border-b-[3px] border-foreground pb-[0.2em]"><Tok t={t} /></span>)}
        <span className="pb-[0.2em]"><Tok t="will" on /></span>
        {["be", "shipped"].map((t, i) => <span key={t} className="sc-in opacity-60" style={wait(500 + i * 200)}><Tok t={t} /></span>)}
      </Row>
      <p><b className="font-semibold">“will”</b> looked only at the underlined tokens before it.</p>
      <p className="sc-fade text-muted-foreground" style={wait(700)}>“be” and “shipped” came later. They change nothing for “will”.</p>
    </Box>
  );
  if (at === 4) return (
    <Box className="max-w-[26em] items-center">
      <div className="grid grid-cols-[1fr_auto] items-center gap-[0.8em]">
        <Model className="min-w-[7em]" />
        <div {...now(true)}><Store rows={["Your", "lamp", "will"]} fresh /></div>
      </div>
      <Label>Two entries for each earlier token</Label>
    </Box>
  );
  if (at === 5) return (
    <Box className="max-w-[22em] items-center text-center">
      <Tok t="will" on />
      {[["Key", "to be found by"], ["Value", "what is taken"]].map(([name, use], i) => (
        <Cardlet key={name} ms={i * 350} className="w-full">
          <p><b className="font-semibold">{name}</b>: {use}</p>
          <p aria-label="a list of numbers" className="tracking-[0.2em] text-muted-foreground">▮▮▮▮▮▮ …</p>
        </Cardlet>
      ))}
    </Box>
  );
  if (at === 6) return (
    <Box className="max-w-[28em] items-center">
      <div className="flex items-center gap-[0.6em]">
        <div {...now(true)} className="sc-left flex flex-col items-center gap-[0.2em]"><Tok t="be" on /><span className="t-small text-muted-foreground">new</span></div>
        <Arrow />
        <Model className="min-w-[6.5em]" />
      </div>
      <p className="t-small flex items-center gap-[0.3em] text-muted-foreground"><ArrowDownIcon aria-hidden="true" className="size-[1.1em] rotate-180" />keys and values of the others</p>
      <Store rows={["Your", "lamp", "will"]} />
    </Box>
  );
  if (at === 7) return (
    <Box className="max-w-[26em] items-center text-center">
      <Cardlet ms={0} on><b className="font-semibold">Pass 1: {count(PROMPT)} tokens</b></Cardlet>
      <div {...now(true)}>
        <span aria-hidden="true" className="mx-auto grid w-fit grid-cols-[repeat(20,0.55em)] gap-[0.2em]">
          {Array.from({ length: ANSWER - 1 }, (_, i) => <i key={i} className="sc-fade block size-[0.55em] rounded-[1px] bg-foreground" style={wait(200 + i * 6)} />)}
        </span>
        <p className="mt-[0.3em]">{ANSWER - 1} passes of 1 token each</p>
      </div>
      <p className="font-semibold tabular-nums">{count(PROMPT)} + {ANSWER - 1} = {count(withCache)}</p>
      <Label>Token {ANSWER} comes out of the last pass and goes nowhere</Label>
    </Box>
  );
  if (at === 8) return (
    <Box className="max-w-[26em] text-center">
      {["Without the cache", "With the cache"].map((name, i) => (
        <Cardlet key={name} ms={i * 400}>
          <Label>{name}</Label>
          <Row className="gap-[0.25em]">{Said.map((t) => <Tok key={t} t={t} />)}</Row>
        </Cardlet>
      ))}
      <p className="sc-in font-semibold" style={wait(800)}>the same tokens</p>
      <Label>Say this is the answer</Label>
    </Box>
  );
  if (at === 9) return (
    <Box className="max-w-[28em]">
      <Label>{count(PROMPT)} prompt tokens, {ANSWER} answer tokens</Label>
      <div>
        <Title className="!mb-[0.4em]">Tokens through the layers</Title>
        <Bars label="6.5em" room="4.8em" thick="1.3em" gap="0.5em" rows={[{ label: "No cache", value: 1, text: count(without) }, { label: "KV cache", value: withCache / without, text: count(withCache), strong: true }]} />
      </div>
      <div {...now(true)}>
        <Title className="!mb-[0.4em]">Time, with a smaller model</Title>
        <Bars label="6.5em" room="4.8em" thick="1.3em" gap="0.5em" ms={500} rows={[{ label: "No cache", value: 1, text: `${speedUp} ×` }, { label: "KV cache", value: 1 / speedUp, text: "1 ×", strong: true }]} />
      </div>
    </Box>
  );
  return (
    <Box className="max-w-[26em] text-center">
      {[["1 token", 0], [`${count(PROMPT)} tokens`, 1]].map(([n, i]) => (
        <div key={n} className="sc-in grid grid-cols-[6.5em_auto_1fr] items-center gap-[0.5em]" style={wait((i as number) * 300)}>
          <Tok>{n}</Tok><Arrow />
          <Cardlet on><b className="font-semibold">all parameters</b></Cardlet>
        </div>
      ))}
      <Label>Both passes need the same parameters</Label>
    </Box>
  );
}

/** The whole prompt as one bar. Kept tokens are pale and dashed, read tokens are dark, and the bar is their real share. */
export const Strip = ({ name, kept, read, start, ms = 0, all }: { name: string; kept: number; read: number; start?: number; ms?: number; all?: boolean }) => (
  <div className="sc-in" style={wait(ms)}>
    <p className="flex flex-wrap justify-between gap-x-[0.8em]"><b className="font-semibold">{name}</b>{start === undefined ? null : <span className="tabular-nums">started after <b className="font-semibold">{start < 1 ? start.toFixed(2) : start.toFixed(1)} s</b></span>}</p>
    <span aria-hidden="true" className="mt-[0.25em] flex h-[1.4em] gap-px">
      {kept ? <i className="rounded-[3px] border border-dashed border-muted-foreground bg-foreground/10" style={{ flex: `${kept} 0 0`, minWidth: "4px" }} /> : null}
      {read ? <i className="rounded-[3px] bg-foreground" style={{ flex: `${read} 0 0`, minWidth: "4px" }} /> : null}
    </span>
    <p className="t-small flex justify-between gap-[0.8em] text-muted-foreground">
      <span>{kept ? `kept: ${count(kept)}` : ""}</span>
      <span>{all ? "read: the whole prompt" : read ? `read: ${count(read)} ${read === 1 ? "token" : "tokens"}` : ""}</span>
    </p>
  </div>
);

export const Time = ({ children }: { children: ReactNode }) => <mark className="rounded-[0.2em] border-[1.5px] border-foreground bg-accent px-[0.2em] font-semibold text-foreground tabular-nums">{children}</mark>;
export const Lines = ({ n = 3 }: { n?: number }) => <span aria-hidden="true" className="flex flex-col gap-[0.35em] py-[0.2em]">{Array.from({ length: n }, (_, i) => <i key={i} className={cn("block h-[0.1875rem] rounded-full bg-track", i === n - 1 && "w-2/3")} />)}</span>;
const Sheet = ({ first, last, tokens }: { first: string; last: string; tokens?: boolean }) => (
  <Frame id="prompt" className="bg-card !py-[0.5em] [&>p]:mb-[0.3em]">
    <p>Time: <Time>{first}</Time>. Ticket …</p>
    <p className="t-small text-muted-foreground">You are the support assistant of Deskly. Answer from the pages below.</p>
    <Lines n={4} />
    <p className="t-small text-muted-foreground">help pages</p>
    <p className="mt-[0.3em]">The customer’s question. The time is <Time>{last}</Time>.</p>
    {tokens ? <p className="t-small mt-[0.3em] text-right font-semibold">{count(fresh.tokens)} tokens</p> : null}
  </Frame>
);

export function RunningOrder({ at }: { at: number }) {
  if (at === 0) return <Box className="max-w-[24em]"><Sheet first="10:41" last="10:41" tokens /></Box>;
  if (at === 1) return (
    <Box className="max-w-[26em]">
      <Strip name="First request" kept={0} read={fresh.tokens} start={fresh.start} all />
      <div {...now(true)}><Strip name="The same prompt again" kept={same.kept} read={same.read} start={same.start} ms={500} /></div>
    </Box>
  );
  if (at === 2) return (
    <Box className="max-w-[26em]">
      <Strip name="The same prompt again" kept={same.kept} read={same.read} start={same.start} />
      <Label>The one token that is read is the last one</Label>
      <Cardlet ms={400}><p {...now(true)}>The customer’s question. The time is <Time>10:42</Time>.</p><Label>the question, with a new time</Label></Cardlet>
    </Box>
  );
  return (
    <Box className="max-w-[26em]">
      <Label>New time in the question only</Label>
      <Strip name="This request" kept={atEnd.kept} read={atEnd.read} start={atEnd.start} />
    </Box>
  );
}

const Request = ({ name, tail, ms }: { name: string; tail: string; ms: number }) => (
  <div className="sc-in" style={wait(ms)}>
    <Label className="!text-left">{name}</Label>
    <div className="flex gap-[0.25em]">
      <Cardlet className="flex-[3] border-dashed border-muted-foreground bg-foreground/10">the same start</Cardlet>
      <Cardlet className="flex-[2]" on>{tail}</Cardlet>
    </div>
  </div>
);
const Break = () => (
  <span className="flex flex-col items-center gap-[0.2em] self-stretch">
    <i aria-hidden="true" className="w-[3px] flex-1 bg-foreground" />
  </span>
);
const Cut = ({ wrong }: { wrong?: boolean }) => (
  <div className="flex items-stretch gap-[0.35em] text-center">
    <Cardlet className="flex-1">fixed text</Cardlet>
    {wrong ? null : <Break />}
    <Cardlet className="flex-1">changing text</Cardlet>
    {wrong ? <Break /> : null}
  </div>
);

export function RunningReuse({ at }: { at: number }) {
  if (at === 0) return (
    <Box className="max-w-[26em] text-center">
      <p>Time: <Time>10:42</Time> <span className="t-small text-muted-foreground">first line, changed</span></p>
      <p className="t-small text-muted-foreground">↑ each later token looked back at it</p>
      <div {...now(true)} className="flex flex-col gap-[0.3em]">
        {["the instruction", "the help pages", "the question"].map((t, i) => <Cardlet key={t} ms={200 + i * 200}>{t}: <b className="font-semibold">new keys and values</b></Cardlet>)}
      </div>
    </Box>
  );
  if (at === 1) return (
    <Box className="max-w-[28em] text-center">
      <Label>The end of the prompt, when only the last time changed</Label>
      <div {...now(true)} className="flex flex-wrap items-end justify-center gap-[0.4em]">
        <span className="opacity-60"><Tok t="10:4" /></span>
        <span className="sc-in flex flex-col items-center"><Tok t="2" on /><span className="t-small">new digit</span></span>
        <span className="sc-in flex flex-col items-center" style={wait(200)}><Tok t="." on /><span className="t-small">full stop</span></span>
        <span className="sc-in flex flex-col items-center" style={wait(400)}><Tok on>…</Tok><span className="t-small">{atEnd.read - 2} added by the program</span></span>
      </div>
      <p className="font-semibold">{atEnd.read} tokens read: the dark ones</p>
    </Box>
  );
  if (at === 2) return (
    <Box className="max-w-[26em]">
      <p {...now(true)} className="text-center">Time: <span className="border-b-[3px] border-muted-foreground">10:4</span><Time>2</Time><span className="t-small block text-muted-foreground">the first line: kept up to the underlined digit</span></p>
      <Strip name="Time changed in the first line" kept={atStart.kept} read={atStart.read} />
    </Box>
  );
  if (at === 3) return (
    <Box className="max-w-[24em]">
      <p className="text-center text-muted-foreground line-through">Time: 10:42</p>
      <Down />
      <Cardlet className="border-dashed border-muted-foreground bg-foreground/10"><Label>fixed, first</Label><p>instruction and help pages</p><Lines /></Cardlet>
      <div {...now(true)}><Cardlet ms={400} on><Label>changes, last</Label><p>Question. The time is <Time>10:42</Time>.</p></Cardlet></div>
    </Box>
  );
  if (at === 4) return (
    <Box className="max-w-[26em]">
      <Title className="!mb-0 text-center">Two requests to a provider</Title>
      <Request name="Request 1" tail="one question" ms={0} />
      <div {...now(true)}><Request name="Request 2" tail="another one" ms={400} /></div>
      <Label>Dashed: reused. The start has at least a minimum length.</Label>
    </Box>
  );
  return (
    <Box className="max-w-[26em]">
      <Label>{at === 5 ? "The thick line is the cache breakpoint: the saved part ends there" : "The mark stands after the changing text"}</Label>
      <div {...now(true)}><Cut wrong={at === 6} /></div>
      {at === 6 ? (
        <Cardlet ms={500} className="text-center">
          <Label>Say the reply of an API to the next request</Label>
          <p className="font-semibold">tokens from the cache: 0</p>
        </Cardlet>
      ) : null}
    </Box>
  );
}
