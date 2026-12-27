import { CpuIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Arrow, Box, Cardlet, Label, Store } from "./running";
import { asked, bandwidth, batches, ceiling, CHANGED, CHAT, FASTER, fileBytes, firstFile, gpuBytes, gpuChats, log, long, longCache, measured, oneChat, oneKey, oneLayer, oneToken, parameters, places, PREFILL, RAM, right, room, short, small, SPARE, total } from "./running.data";
import { Bars, Note, now, Title, wait } from "./shapes";
import { count, Down, Row, Tok } from "./tokens";

const gb = (bytes: number, digits = 2) => (bytes / 1e9).toFixed(digits);
const span = (list: number[], digits = 0) => `${Math.min(...list).toFixed(digits)} to ${Math.max(...list).toFixed(digits)}`;
const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!;
const Cells = ({ n, columns, className, ms = 0 }: { n: number; columns: number; className?: string; ms?: number }) => (
  <span aria-hidden="true" className="mx-auto grid w-fit gap-[2px]" style={{ gridTemplateColumns: `repeat(${columns}, 0.55em)` }}>
    {Array.from({ length: n }, (_, i) => <i key={i} className={cn("sc-fade block size-[0.55em] rounded-[1px] bg-foreground/60", className)} style={wait(ms + Math.min(i * 4, 500))} />)}
  </span>
);
const HEADS = 4;

export function RunningKept({ at }: { at: number }) {
  if (at === 0) return (
    <Box className="max-w-[24em] items-center text-center">
      <Row className="gap-[0.35em]">{["Your", "lamp", "will"].map((t) => <Tok key={t} t={t} />)}<span className="sc-in"><Tok t="be" on /></span></Row>
      <p className="sc-fade text-[2em] font-semibold" style={wait(500)}>?</p>
      <Label>What must the new token “be” get from the older ones?</Label>
    </Box>
  );
  if (at === 1) return (
    <Box className="max-w-[22em] text-center">
      <svg viewBox="0 0 300 96" className="w-full" role="img" aria-label="Lines from the new token back to the earlier tokens. The line to “lamp” is the thickest.">
        {[[40, 2], [120, 7], [200, 3.5]].map(([x, w], i) => <path key={x} pathLength="1" d={`M265 88 C 265 10, ${x} 10, ${x} 88`} fill="none" stroke="currentColor" strokeWidth={w} className="sc-line" style={wait(i * 250)} />)}
      </svg>
      <div className="grid grid-cols-4 gap-[0.3em]">{["Your", "lamp", "will", "be"].map((t, i) => <span key={t} className="flex justify-center"><Tok t={t} on={i === 3} /></span>)}</div>
      <Label>Attention. A thicker line: “be” takes more from that token.</Label>
    </Box>
  );
  if (at >= 2 && at <= 4) {
    const weight = [0.2, 1, 0.45];
    return (
      <Box className="max-w-[26em]">
        <div {...now(true)} className="grid grid-cols-3 gap-[0.4em] text-center">
          {["Your", "lamp", "will"].map((t, i) => (
            <div key={t} className="flex flex-col items-center gap-[0.3em]">
              <Tok t={t} />
              <Cardlet className="t-small w-full">key</Cardlet>
              {at >= 3 ? <Cardlet ms={i * 120} className="t-small w-full">value</Cardlet> : null}
              {at >= 3 ? (
                <span aria-hidden="true" className="flex h-[2.6em] w-full items-end justify-center"><i className="sc-rise block w-[1.6em] rounded-[2px] bg-foreground" style={{ height: `${weight[i]! * 100}%`, ...wait(400 + i * 150) }} /></span>
              ) : null}
            </div>
          ))}
        </div>
        {at >= 3 ? <Label>Bars: the attention weight of each earlier token</Label> : null}
        {at === 4 ? <p aria-hidden="true" className="sc-fade text-center text-muted-foreground">↓ that much of each value ↓</p> : null}
        <div className="flex items-center justify-center gap-[0.5em]">
          <Tok t="be" on />
          <span className="t-small">{at === 2 ? "has a query: what it looks for" : at === 3 ? "its query matches “lamp” best" : "takes most from “lamp”"}</span>
        </div>
      </Box>
    );
  }
  if (at === 5) return (
    <Box className="max-w-[26em] items-center">
      <p className="t-small flex gap-[0.4em] text-muted-foreground">{["Your", "lamp", "will"].map((t) => <span key={t} className="rounded border border-dashed border-control-border px-[0.4em] opacity-60">query of “{t}”</span>)}</p>
      <Label>The queries did their job, and are not kept</Label>
      <Down />
      <div {...now(true)}><Store rows={["Your", "lamp", "will"]} fresh /></div>
    </Box>
  );
  if (at === 6) return (
    <Box className="max-w-[26em] text-center">
      <Title className="!mb-0">One layer</Title>
      <div {...now(true)} className="grid grid-cols-4 gap-[0.4em]">
        {Array.from({ length: HEADS }, (_, i) => (
          <Cardlet key={i} ms={i * 150} className="!px-[0.3em]"><b className="font-semibold">head {i + 1}</b><span className="t-small block">key</span><span className="t-small block">value</span></Cardlet>
        ))}
      </div>
      <Label>{HEADS} heads of a layer are shown. Each has its own keys and values.</Label>
    </Box>
  );
  if (at === 7) return (
    <Box className="max-w-[28em] text-center">
      <Title className="!mb-0">{small.heads} heads of one layer of our model</Title>
      <div {...now(true)} className="grid grid-cols-4 gap-[0.4em]">
        {Array.from({ length: small.kv_heads }, (_, i) => (
          <Cardlet key={i} ms={i * 80} className="!px-[0.2em]">
            <span className="t-small flex justify-center gap-[0.3em]"><i className="rounded border px-[0.3em] not-italic">query</i><i className="rounded border px-[0.3em] not-italic">query</i></span>
            <b className="t-small mt-[0.2em] block font-semibold">1 key, 1 value</b>
          </Cardlet>
        ))}
      </div>
      <Label>{small.heads} queries share {small.kv_heads} keys and {small.kv_heads} values</Label>
    </Box>
  );
  return (
    <Box className="max-w-[28em] text-center">
      <Title className="!mb-0">Programs that keep a KV cache</Title>
      <div {...now(true)} className="grid grid-cols-[1fr_auto_1fr] items-center gap-[0.5em]">
        <div className="flex flex-col gap-[0.4em]">{["Ollama", "llama.cpp"].map((n, i) => <Cardlet key={n} ms={i * 200} on><b className="font-semibold">{n}</b></Cardlet>)}</div>
        <Arrow />
        <Cardlet ms={400}>your machine</Cardlet>
        <Cardlet ms={600} on><b className="font-semibold">vLLM</b></Cardlet>
        <Arrow />
        <Cardlet ms={800}>a server with many users</Cardlet>
      </div>
    </Box>
  );
}

const KeyCells = () => <Cells n={small.head_size} columns={16} />;
const Factor = ({ n, name }: { n: string; name: string }) => (
  <span className="flex flex-col items-center"><b className="text-[1.3em] font-semibold tabular-nums">{n}</b><span className="t-small text-muted-foreground">{name}</span></span>
);
const Times = () => <span aria-label="times">×</span>;

export function RunningBytes({ at }: { at: number }) {
  if (at === 0) return (
    <Box className="max-w-[24em] items-center text-center">
      <Title className="!mb-0">One key</Title>
      <div {...now(true)}><KeyCells /></div>
      <p><b className="font-semibold">{small.head_size} numbers</b> × 2 bytes = <b className="font-semibold">{oneKey} bytes</b></p>
      <Label>Our model: {small.layers} layers, {small.kv_heads} key-value heads in each</Label>
    </Box>
  );
  if (at === 1) return (
    <Box className="max-w-[26em] items-center text-center">
      <div className="flex items-center gap-[0.4em]">
        <Cardlet ms={0}>key <b className="font-semibold">{oneKey}</b></Cardlet>+<Cardlet ms={150}>value <b className="font-semibold">{oneKey}</b></Cardlet>= {2 * oneKey} bytes
      </div>
      <Down />
      <div {...now(true)} className="grid grid-cols-4 gap-[0.3em]">
        {Array.from({ length: small.kv_heads }, (_, i) => <Cardlet key={i} ms={300 + i * 80} className="t-small">{2 * oneKey}</Cardlet>)}
      </div>
      <p>One layer: <b className="font-semibold">{count(oneLayer)} bytes</b></p>
    </Box>
  );
  if (at === 2) return (
    <Box className="max-w-[24em] items-center text-center">
      <span aria-hidden="true" className="flex w-full flex-col gap-[2px]">
        {Array.from({ length: small.layers }, (_, i) => <i key={i} className="sc-fade block h-[0.28em] rounded-[1px] bg-foreground/60" style={wait(i * 20)} />)}
      </span>
      <p>{small.layers} layers × {count(oneLayer)} bytes</p>
      <p {...now(true)}>One token: <b className="font-semibold">{count(oneToken)} bytes</b></p>
    </Box>
  );
  if (at === 3) return (
    <Box className="max-w-[26em] items-center text-center">
      <span aria-hidden="true" className="flex h-[4em] w-full gap-px">
        {Array.from({ length: 60 }, (_, i) => <i key={i} className="sc-rise block flex-1 bg-foreground/60" style={wait(i * 10)} />)}
      </span>
      <Label>{count(CHAT)} tokens, each with {count(oneToken)} bytes</Label>
      <p {...now(true)} className="text-[1.3em] font-semibold">{gb(oneChat)} GB for one chat</p>
    </Box>
  );
  if (at === 4) return (
    <Box className="max-w-[30em]">
      <div {...now(true)} className="flex flex-wrap items-start justify-center gap-[0.45em] text-center">
        <Factor n="2" name="key, value" /><Times /><Factor n={String(small.layers)} name="layers" /><Times /><Factor n={String(small.kv_heads)} name="kv heads" /><Times />
        <Factor n={String(small.head_size)} name="numbers" /><Times /><Factor n="2" name="bytes" /><Times /><Factor n={count(CHAT)} name="tokens" />
      </div>
      <Label>The result is in bytes: {count(oneChat)}</Label>
    </Box>
  );
  if (at === 5) return (
    <Box className="max-w-[28em] text-center">
      <Label>A line that llama.cpp prints at its start</Label>
      <code {...now(true)} className="sc-in rounded-lg border bg-card px-[0.6em] py-[0.5em] font-mono text-[0.95em]">KV buffer size = {log.mib.toFixed(2)} MiB</code>
      <p className="sc-fade" style={wait(500)}>{count(log.cells)} tokens × {count(oneToken)} bytes = {count(log.cells * oneToken)} bytes</p>
      <p className="sc-fade font-semibold" style={wait(800)}>the same {log.mib.toFixed(0)} MiB</p>
    </Box>
  );
  if (at === 6) return (
    <Box className="max-w-[22em] text-center">
      <p className="text-[1.4em] font-semibold">1 MiB = 1,048,576 bytes</p>
      <Label>A million bytes is 1,000,000</Label>
    </Box>
  );
  return (
    <Box className="max-w-[26em] text-center">
      <Title className="!mb-0">Reserved at the start, for 4 chats</Title>
      <div {...now(true)} className="grid grid-cols-4 gap-[0.35em]">
        {[0.45, 0.9, 0.25, 0.6].map((used, i) => (
          <div key={i} className="flex flex-col gap-[0.2em]">
            <span aria-hidden="true" className="flex h-[7em] flex-col justify-end rounded-md border-[1.5px] border-muted-foreground"><i className="sc-rise block rounded-[3px] bg-foreground/60" style={{ height: `${used * 100}%`, ...wait(i * 150) }} /></span>
            <span className="t-small">place {i + 1}</span>
          </div>
        ))}
      </div>
      <Label>Each frame: room for the longest chat allowed. Filled: what a chat uses now.</Label>
    </Box>
  );
}

/** The memory of one machine as a bar of its real size. It has this form each time that it comes back. */
interface Part { name: string; bytes: number; kind: "parameters" | "free" | "caches" | "other"; blocks?: number; out?: number }
const FILL = { parameters: "bg-foreground text-background", free: "border border-dashed border-muted-foreground", caches: "bg-foreground/20", other: "border border-muted-foreground bg-track" };
const Memory = ({ parts, of = RAM, title }: { parts: Part[]; of?: number; title?: string }) => (
  <div>
    {title ? <p className="mb-[0.3em] text-center font-semibold">{title}</p> : null}
    <div className="flex h-[3em] w-full overflow-hidden rounded-lg border-[1.5px] border-muted-foreground">
      {parts.map((p) => (
        <span key={p.name} className={cn("sc-bar flex gap-px", p.blocks ? "" : FILL[p.kind])} style={{ width: `${(100 * p.bytes) / of}%` }}>
          {p.blocks ? Array.from({ length: p.blocks }, (_, i) => <i key={i} className={cn("sc-fade flex-1", i === p.out ? "border border-dashed border-foreground" : FILL.caches)} style={wait(300 + i * 25)} />) : null}
        </span>
      ))}
    </div>
    <ul className="t-small mt-[0.4em] flex flex-wrap gap-x-[1em] gap-y-[0.2em]">
      {parts.map((p) => <li key={p.name} className="flex items-center gap-[0.35em]"><i aria-hidden="true" className={cn("size-[0.85em] rounded-[2px]", FILL[p.kind])} />{p.name}</li>)}
    </ul>
  </div>
);
const PARAMS: Part = { name: `parameters ${gb(parameters)} GB`, bytes: parameters, kind: "parameters" };
const KEPT: Part = { name: `kept free ${gb(SPARE, 0)} GB`, bytes: SPARE, kind: "free" };
const CHATS = Math.floor(room / oneChat);
const Experts = ({ lit }: { lit: number[] }) => (
  <div className="grid grid-cols-4 gap-[0.35em] text-center">
    {Array.from({ length: 8 }, (_, i) => <Cardlet key={i} ms={i * 60} on={lit.includes(i)} className={cn("t-small !px-[0.2em]", lit.includes(i) && "bg-accent font-semibold")}>part {i + 1}</Cardlet>)}
  </div>
);

export function RunningFit({ at }: { at: number }) {
  const box = "max-w-[28em]";
  if (at === 0) return <Box className={box}><Memory title="Memory" parts={[PARAMS]} /><Label>One time for all chats</Label></Box>;
  if (at === 1) return <Box className={box}><Memory title={`Memory: ${gb(RAM, 0)} GB`} parts={[PARAMS, KEPT, { name: `for KV caches ${gb(room)} GB`, bytes: room, kind: "caches" }]} /></Box>;
  if (at === 2) return (
    <Box className={box}>
      <Memory title={`Memory: ${gb(RAM, 0)} GB`} parts={[PARAMS, KEPT, { name: `${CHATS} chats, ${gb(oneChat)} GB each`, bytes: room, kind: "caches", blocks: CHATS }]} />
      <Label>One block is the KV cache of one chat</Label>
    </Box>
  );
  if (at === 3) return (
    <Box className={cn(box, "items-stretch")}>
      <div {...now(true)} className="flex flex-col items-center gap-[0.3em]">
        <p className="flex items-center gap-[0.4em] font-semibold"><CpuIcon aria-hidden="true" className="size-[1.3em]" />GPU: many calculations at once</p>
        <Cells n={96} columns={24} />
        <Label>Each square calculates</Label>
      </div>
      <Memory title="Memory of the GPU" parts={[PARAMS, { name: "KV caches", bytes: room, kind: "caches" }]} of={parameters + room} />
    </Box>
  );
  if (at === 4) return <Box className={box}><Memory title={`Our laptop: ${gb(RAM, 0)} GB`} parts={[{ name: `GPU may use ${gb(gpuBytes, 1)} GB`, bytes: gpuBytes, kind: "caches" }, { name: "other programs", bytes: RAM - gpuBytes, kind: "other" }]} /></Box>;
  if (at === 5) return (
    <Box className={box}>
      <Memory title={`Our laptop: ${gb(RAM, 0)} GB`} parts={[PARAMS, { name: `${gpuChats} chats`, bytes: gpuBytes - parameters, kind: "caches", blocks: gpuChats }, { name: "other programs", bytes: RAM - gpuBytes, kind: "other" }]} />
      <p {...now(true)} className="text-center tabular-nums">{gb(gpuBytes, 1)} − {gb(parameters)} = <b className="font-semibold">{gb(gpuBytes - parameters)} GB</b> for chats</p>
    </Box>
  );
  return (
    <Box className={cn(box, "text-center")}>
      <Title className="!mb-0">Parameters of a mixture of experts</Title>
      <div {...now(true)}><Experts lit={[1, 6]} /></div>
      <Label>All parts are in memory. One token uses the two framed ones.</Label>
    </Box>
  );
}

const Chip = ({ name, children }: { name: string; children?: ReactNode }) => (
  <Cardlet className="text-center"><p className="flex items-center justify-center gap-[0.3em] font-semibold">{name}</p>{children}</Cardlet>
);
const Flow = ({ from, to, note }: { from: ReactNode; to: ReactNode; note: string }) => (
  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-[0.6em]">
    {from}
    <span className="flex flex-col items-center"><Arrow className="sc-left" /></span>
    {to}
    <span className="t-small col-span-3 text-center text-muted-foreground">{note}</span>
  </div>
);
const Divide = ({ size, result, of }: { size: string; result: number; of: string }) => (
  <Box className="max-w-[24em] items-center text-center">
    <Cardlet ms={0}>each second: <b className="font-semibold">{gb(bandwidth, 0)} GB</b> can be read</Cardlet>
    <span aria-label="divided by" className="text-[1.6em] leading-none">÷</span>
    <Cardlet ms={250}>each token: <b className="font-semibold">{size}</b> {of}</Cardlet>
    <span aria-hidden="true" className="h-[1.5px] w-[10em] bg-foreground" />
    <p {...now(true)} className="sc-in text-[1.3em] font-semibold" style={wait(500)}>about {result} tokens a second</p>
    <Label>A ceiling: the real speed is below it</Label>
  </Box>
);
const GUESSES = [["lamp", true], ["will", true], ["soon", false]] as const;

export function RunningLimit({ at }: { at: number }) {
  if (at === 0) return (
    <Box className="max-w-[26em]">
      <Flow from={<Chip name="Memory"><p className="t-small">all parameters</p></Chip>} to={<Chip name="Processor"><p className="t-small">1 token</p></Chip>} note="parameters travel to the processor" />
    </Box>
  );
  if (at === 1) return (
    <Box className="max-w-[28em] text-center">
      <div {...now(true)} className="grid grid-cols-[auto_auto_auto] items-center justify-center gap-[0.8em]">
        <Chip name="Memory"><Cells n={120} columns={12} /></Chip>
        <Arrow className="sc-left" />
        <Chip name="Processor"><Cells n={4} columns={2} ms={600} /></Chip>
      </div>
      <Label>The processor holds only a few parameters at a time. For the next token, they travel again.</Label>
    </Box>
  );
  if (at === 2) return (
    <Box className="max-w-[28em] text-center">
      <div className="grid grid-cols-[auto_1fr_auto] items-center">
        <Chip name="Memory" />
        <span {...now(true)} aria-hidden="true" className="sc-bar mx-[2px] block h-[1.4em] border-y-[2px] border-foreground bg-foreground/10" />
        <Chip name="Processor" />
      </div>
      <p><b className="font-semibold">memory bandwidth</b>: bytes each second</p>
    </Box>
  );
  if (at === 3) return <Divide size="14 GB" result={Math.round(bandwidth / 14e9)} of="for 7 billion × 2 bytes" />;
  if (at === 4) return <Divide size={`${gb(firstFile)} GB`} result={ceiling} of="for the whole file" />;
  if (at === 5) return (
    <Box className="max-w-[28em]">
      <Title className="!mb-0">Tokens a second, file of {gb(firstFile)} GB</Title>
      <Bars label="6.5em" room="3em" rows={[{ label: "Ceiling", value: 1, text: String(ceiling), tone: "quiet" }, { label: "Measured", value: measured / ceiling, text: String(measured), strong: true }]} />
      <Note>Measured: one token every {short.each.toFixed(0)} ms, short prompt.</Note>
    </Box>
  );
  if (at === 6) return (
    <Box className="max-w-[28em] items-center text-center">
      <Experts lit={[1, 6]} />
      <Down />
      <div {...now(true)} className="flex items-center gap-[0.6em]"><Cardlet on className="t-small">part 2</Cardlet><Cardlet on className="t-small">part 7</Cardlet><Arrow /><Chip name="Processor" /></div>
      <Label>Only the framed parts are read for this token</Label>
    </Box>
  );
  if (at === 7) return (
    <Box className="max-w-[28em] text-center">
      <Flow from={<Chip name="Memory"><p className="t-small">one read of the parameters</p></Chip>} to={<Chip name="Prefill"><Row className="gap-[0.2em]">{["Where", "is", "my", "lamp", "?"].map((t) => <Tok key={t} t={t} />)}</Row></Chip>} note="one read serves many prompt tokens" />
    </Box>
  );
  if (at === 8) return (
    <Box className="max-w-[28em] text-center">
      <Flow
        from={<Chip name="Memory"><p className="t-small">parameters</p><p {...now(true)} className="t-small mt-[0.3em] rounded border-[1.5px] border-foreground bg-accent font-semibold">KV cache</p></Chip>}
        to={<Chip name="Processor"><p className="t-small">1 new token</p></Chip>}
        note="both travel; a longer chat has a longer KV cache" />
    </Box>
  );
  if (at === 9) {
    const all = firstFile + longCache;
    return (
      <Box className="max-w-[30em]">
        <Title className="!mb-0">Read for one token, and its time</Title>
        {[{ name: "Short prompt", cache: 0, ms: short.each }, { name: "Long prompt", cache: longCache, ms: long.each }].map((r) => (
          <div key={r.name} {...now(r.cache > 0)}>
            <p className="flex justify-between gap-[0.6em]"><b className="font-semibold">{r.name}</b><span>{r.ms.toFixed(0)} ms</span></p>
            <span aria-hidden="true" className="flex h-[1.4em] gap-px">
              <i className="sc-bar block rounded-[3px] bg-foreground" style={{ width: `${(100 * firstFile) / all}%` }} />
              {r.cache ? <i className="sc-bar block flex-1 rounded-[3px] bg-foreground/30" style={wait(400)} /> : null}
            </span>
            <p className="t-small text-muted-foreground">file {gb(firstFile)} GB{r.cache ? ` + KV cache ${gb(r.cache)} GB` : ""}</p>
          </div>
        ))}
      </Box>
    );
  }
  return (
    <Box className="max-w-[28em] items-center text-center">
      {at === 10 ? (
        <>
          <Cardlet ms={0}>Small model guesses</Cardlet>
          <Row className="gap-[0.4em]">{GUESSES.map(([t], i) => <span key={t} className="sc-in" style={wait(200 + i * 150)}><Tok t={t} /></span>)}</Row>
          <Down />
          <div {...now(true)}><Cardlet on ms={700}><b className="font-semibold">Large model</b>: all three in one forward pass</Cardlet></div>
        </>
      ) : (
        <>
          <Title className="!mb-0">After the large model has checked</Title>
          <div {...now(true)} className="flex gap-[0.8em]">
            {GUESSES.map(([t, ok], i) => (
              <span key={t} className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(i * 250)}>
                <span className={cn(!ok && "line-through opacity-60")}><Tok t={t} on={ok} /></span>
                <b className="t-small font-semibold">{ok ? "kept" : "wrong"}</b>
              </span>
            ))}
          </div>
          <Label>Two tokens for one pass of the large model</Label>
        </>
      )}
    </Box>
  );
}

const BITS = [16, 8, 4] as const;
const NAMES = ["16-bit", "8-bit", "4-bit"] as const;

export function RunningSmall({ at }: { at: number }) {
  const box = "max-w-[28em]";
  if (at === 0) return (
    <Box className={box}>
      <Title className="!mb-0 text-center">One parameter</Title>
      {BITS.map((bits, i) => (
        <div key={bits} className="sc-in grid grid-cols-[4em_1fr_5.5em] items-center gap-[0.6em]" style={wait(i * 250)}>
          <b className="font-semibold">{bits} bits</b>
          <span aria-hidden="true" className="flex gap-px">{Array.from({ length: 16 }, (_, k) => <i key={k} className={cn("block h-[1.2em] flex-1 rounded-[1px]", k < bits && "bg-foreground/60")} />)}</span>
          <span className="t-small">{["2 bytes", "1 byte", "half a byte"][i]}</span>
        </div>
      ))}
    </Box>
  );
  if (at === 1) return (
    <Box className={box}>
      <Title className="!mb-0">One model, three files</Title>
      <Bars label="4.5em" room="4.5em" rows={fileBytes.map((b, i) => ({ label: NAMES[i], value: b / fileBytes[0]!, text: `${gb(b)} GB` }))} />
    </Box>
  );
  if (at === 2) {
    const speed = [1, middle(FASTER.q8_0), (FASTER.q4_K_M[0]! + FASTER.q4_K_M[1]!) / 2];
    return (
      <Box className={box}>
        <Title className="!mb-0">Writing speed, 16-bit file as 1</Title>
        <Bars label="4.5em" room="5.5em" rows={NAMES.map((n, i) => ({ label: n, value: speed[i]! / speed[2]!, text: i === 0 ? "1" : i === 1 ? `about ${speed[1]!.toFixed(1)}` : span(FASTER.q4_K_M, 1) }))} />
      </Box>
    );
  }
  if (at === 3) return (
    <Box className={box}>
      <Label>Time for one token, in its parts</Label>
      {[["16-bit", "flex-[6]"], ["4-bit", "flex-[2]"]].map(([name, grow], i) => (
        <div key={name} {...now(i === 1)} className="sc-in grid grid-cols-[4em_1fr] items-center gap-[0.6em]" style={wait(i * 300)}>
          <b className="font-semibold">{name}</b>
          <span className="t-small flex gap-px text-center">
            <span className={cn("rounded-[3px] bg-foreground px-[0.3em] py-[0.3em] text-background", grow)}>read file</span>
            <span className="flex-[4] rounded-[3px] bg-foreground/20 px-[0.3em] py-[0.3em]">calculation, KV cache</span>
            {i ? <span aria-hidden="true" className="flex-[4]" /> : null}
          </span>
        </div>
      ))}
    </Box>
  );
  if (at === 4) return (
    <Box className={box}>
      <Title className="!mb-0">Prefill, tokens a second</Title>
      <Bars label="4.5em" room="4em" rows={[{ label: "16-bit", value: 1, text: count(Math.round(PREFILL.fp16 / 10) * 10) }, { label: "4-bit", value: PREFILL.q4_K_M / PREFILL.fp16, text: count(Math.round(PREFILL.q4_K_M / 10) * 10) }]} />
    </Box>
  );
  if (at === 5) return (
    <Box className={cn(box, "text-center")}>
      <Title className="!mb-0">Right answers of {asked} questions</Title>
      <div {...now(true)} className="grid grid-cols-3 gap-[0.5em]">
        {NAMES.map((n, i) => <Cardlet key={n} ms={i * 200}><Label>{n}</Label><b className="text-[1.6em] font-semibold tabular-nums">{right[i]}</b></Cardlet>)}
      </div>
    </Box>
  );
  if (at === 6) return (
    <Box className={cn(box, "items-center text-center")}>
      <Cardlet ms={0}>Say a help page reads: “Refunds take five working <span className="rounded border-[1.5px] border-foreground bg-accent px-[0.5em] font-semibold">?</span>”</Cardlet>
      <Down />
      <div {...now(true)} className="grid grid-cols-3 gap-[0.5em]">
        {NAMES.map((n, i) => <Cardlet key={n} ms={300 + i * 200}><b className="font-semibold">{n}</b><Label>names a token</Label></Cardlet>)}
      </div>
      <Label>Asked at {count(places)} places of our help pages</Label>
    </Box>
  );
  if (at === 7) return (
    <Box className={box}>
      <Title className="!mb-0">Another top token than the 16-bit file</Title>
      <Bars label="4.5em" room="3em" rows={[{ label: "8-bit", value: CHANGED.q8_0 / places, text: String(CHANGED.q8_0) }, { label: "4-bit", value: CHANGED.q4_K_M / places, text: String(CHANGED.q4_K_M), strong: true }]} />
      <Note>The full width would be all {count(places)} places.</Note>
    </Box>
  );
  return (
    <Box className={cn(box, "items-center text-center")}>
      <Cardlet ms={0}>many of your own questions</Cardlet>
      <Down />
      <Cardlet ms={250} on><b className="font-semibold">4-bit file</b></Cardlet>
      <Down />
      <div {...now(true)}><Cardlet ms={500}>check each answer: right or wrong?</Cardlet></div>
    </Box>
  );
}

/** Chats as rows on one time line. `from` and `for` are shares of the width, and a sketch without numbers. */
interface Run { name: string; from: number; for: number; chat?: string }
const Gantt = ({ rows, note }: { rows: Run[][]; note?: ReactNode }) => (
  <div>
    <ul className="flex flex-col gap-[0.35em]">
      {rows.map((runs, i) => (
        <li key={i} className="grid grid-cols-[4.5em_1fr] items-center gap-[0.5em]">
          <span className="t-small font-medium">{runs[0]!.name}</span>
          <span className="relative block h-[1.6em]">
            {runs.map((r) => <i key={r.from} className="sc-bar t-small absolute inset-y-0 overflow-hidden rounded-[3px] bg-foreground text-center text-background not-italic" style={{ left: `${r.from}%`, width: `calc(${r.for}% - 2px)`, ...wait(r.from * 8) }}>{r.chat}</i>)}
          </span>
        </li>
      ))}
    </ul>
    {note}
    <p aria-hidden="true" className="t-small mt-[0.3em] flex justify-end gap-[0.3em] text-muted-foreground">time <Arrow /></p>
  </div>
);
const QUEUE: Run[][] = [0, 1, 2, 3].map((i) => [{ name: `Chat ${i + 1}`, from: i * 25, for: 25, chat: "answer" }]);
const Waits = ({ note }: { note: string }) => (
  <Gantt rows={QUEUE} note={<div className="mt-[0.3em] grid grid-cols-[4.5em_1fr] gap-[0.5em]"><span /><div style={{ width: "75%" }}><span aria-hidden="true" className="block h-[0.45em] border-x-[1.5px] border-b-[1.5px] border-foreground" /><p className="text-center font-semibold">{note}</p></div></div>} />
);
const PLACES = (next: boolean): Run[][] => [[95, "A"], [35, "B"], [60, "C"], [45, "D"]].map(([length, chat], i) => {
  const first: Run = { name: `Place ${i + 1}`, from: 0, for: Number(length) * (next ? 0.75 : 1), chat: String(chat) };
  return next && i % 2 ? [first, { name: first.name, from: first.for, for: 45, chat: i === 1 ? "E" : "F" }] : [first];
});

export function RunningQueue({ at }: { at: number }) {
  const box = "max-w-[28em]";
  const wait4 = `chat 4 waits${at === 1 ? ` ${span(batches.map((b) => b.queue))} s` : ""}`;
  if (at <= 1) return <Box className={box}><Title className="!mb-0">One after the other</Title><div {...now(true)}><Waits note={wait4} /></div></Box>;
  if (at === 2) return (
    <Box className={box}>
      <Flow from={<Chip name="Memory"><p className="t-small">one read of the parameters</p></Chip>}
        to={<div {...now(true)} className="flex flex-col gap-[0.3em]">{[1, 2, 3, 4].map((i) => <Cardlet key={i} ms={i * 150} className="t-small text-center">chat {i}: next token</Cardlet>)}</div>}
        note="one read serves four chats" />
    </Box>
  );
  return (
    <Box className={box}>
      <Title className="!mb-0">{at === 3 ? "Static batching" : "Continuous batching"}</Title>
      <div {...now(true)}><Gantt rows={PLACES(at === 4)} /></div>
      <Label>{at === 3 ? "A, B, C, D are chats. A place stays empty until the longest chat ends." : "E and F move in as soon as B and D end."}</Label>
    </Box>
  );
}

const Wait = ({ who, queue, batch }: { who: string; queue: number[]; batch: number[] }) => {
  const most = Math.max(...batches.map((b) => b.queue));
  const scale = middle(batches.map((b) => b.queue));
  return (
    <Box className="max-w-[30em]">
      <Title className="!mb-0">{who}: seconds to its first token</Title>
      <Bars label="4.5em" room="5.5em" rows={[{ label: "Queue", value: middle(queue) / Math.max(scale, most), text: span(queue, queue[0]! < 2 ? 1 : 0), tone: "quiet" }, { label: "Batch", value: middle(batch) / Math.max(scale, most), text: span(batch, 1), strong: true }]} />
    </Box>
  );
};

export function RunningShared({ at }: { at: number }) {
  if (at === 0) {
    const totals = batches.map((b) => b.total);
    return (
      <Box className="max-w-[30em]">
        <Title className="!mb-0">Tokens a second, all chats together</Title>
        <Bars label="6em" room="5.5em" rows={[{ label: "1 chat", value: 1 / Math.max(...totals), text: "1", tone: "quiet" }, { label: "4 chats", value: middle(totals) / Math.max(...totals), text: `${total} ×`, strong: true }]} />
      </Box>
    );
  }
  if (at === 1) return (
    <Box className="max-w-[28em]">
      <Title className="!mb-0">The time of one batch</Title>
      <div {...now(true)} className="t-small flex gap-px text-center">
        <span className="sc-in flex-[2] rounded-[3px] bg-foreground/20 px-[0.4em] py-[0.6em]">read the four prompts</span>
        <span className="sc-in flex-[3] rounded-[3px] bg-foreground px-[0.4em] py-[0.6em] text-background" style={wait(300)}>write the four answers</span>
      </div>
      <Label>The total counts the whole time, so both parts</Label>
    </Box>
  );
  if (at === 2) return <Wait who="The fourth chat" queue={batches.map((b) => b.queue)} batch={batches.map((b) => b.batch)} />;
  if (at === 3) return <Wait who="The first chat" queue={batches.map((b) => b.queueFirst)} batch={batches.map((b) => b.batchFirst)} />;
  const paused = at === 5;
  return (
    <Box className="max-w-[28em]">
      <Memory title={`Memory: ${gb(RAM, 0)} GB`} parts={[PARAMS, KEPT, { name: "KV caches", bytes: room, kind: "caches", blocks: CHATS, out: paused ? CHATS - 1 : undefined }]} />
      <div {...now(true)} className="flex justify-end">
        <Cardlet ms={600} on className="text-center">{paused ? <><b className="font-semibold">one chat is paused</b><Label>its cache is computed again later, or comes back from other memory</Label></> : <><b className="font-semibold">a new chat waits</b><Label>no room for its cache</Label></>}</Cardlet>
      </div>
    </Box>
  );
}
