import { CpuIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Arrow, Asked, Box, Cardlet, Label, STACK, Store, STORED } from "./running";
import { asked, bandwidth, batches, ceiling, CHANGED, CHAT, CONTEXT, TABLE, UNIQUE, FASTER, KEYS, OTHER_HEADS, QUERY, TOKENS, VALUES, WEIGHTS, bitsOfFile, fileBytes, firstFile, gpuBytes, gpuChats, log, long, longCache, measured, oneChat, oneKey, oneLayer, oneToken, parameters, places, PREFILL, RAM, restBytes, right, room, short, small, SPARE, total } from "./running.data";
import { Bars, Note, now, Say, Title, wait } from "./shapes";
import { count, Down, Row, Tok } from "./tokens";
import { Fan, thick, Vec } from "./vector";

const gb = (bytes: number, digits = 2) => (bytes / 1e9).toFixed(digits);
const span = (list: number[], digits = 0) => `${Math.min(...list).toFixed(digits)} to ${Math.max(...list).toFixed(digits)}`;
const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!;
const Cells = ({ n, columns, className, ms = 0 }: { n: number; columns: number; className?: string; ms?: number }) => (
  <span aria-hidden="true" className="mx-auto grid w-fit gap-[2px]" style={{ gridTemplateColumns: `repeat(${columns}, 0.55em)` }}>
    {Array.from({ length: n }, (_, i) => <i key={i} className={cn("sc-fade block size-[0.55em] rounded-[1px] bg-foreground/60", className)} style={wait(ms + Math.min(i * 4, 500))} />)}
  </span>
);
const Held = ({ name, of }: { name: string; of: number[] }) => <span className="flex flex-col items-center"><span className="t-small text-muted-foreground">{name}</span><Vec of={of} small /></span>;
/** Attention of “be” to the prompt, the tokens before it and itself. */
const Attention = ({ at }: { at: number }) => (
  <Fan to={4} tall="3.6em" items={TOKENS.map((t, i) => ({
    t, on: t === "be",
    line: thick(WEIGHTS[i]! / 100),
    label: at === 2 ? `${WEIGHTS[i]}%` : undefined,
    under: at === 1 ? undefined : <span className={cn("flex flex-col", t === "prompt" && cn("rounded-md", STACK))}><Held name="key" of={KEYS[t]} /><Held name="value" of={VALUES[t]} /></span>,
  }))} target={at === 1 ? undefined : <span className="sc-in" style={wait(400)}><Held name="query" of={QUERY} /></span>} />
);

export function RunningKept({ at }: { at: number }) {
  if (at === 0) return (
    <Box className="max-w-[24em] items-center text-center">
      <Asked />
      <Row className="gap-[0.35em]">{["Your", "lamp", "will"].map((t) => <Tok key={t} t={t} />)}<span className="sc-in"><Tok t="be" on /></span></Row>
      <p className="sc-fade text-[2em] font-semibold" style={wait(500)}>?</p>
      <Label>What must the new token “be” get from the older ones?</Label>
    </Box>
  );
  if (at === 1 || at === 2) return (
    <Box className="max-w-[28em] text-center">
      <Asked />
      <div {...now(true)}><Attention at={at} /></div>
      <Label>{at === 1 ? "A thicker line: “be” takes more from that token. It looks at itself too." : "Say these are the attention weights. They add up to 100%, and “lamp” has the most."}</Label>
      <Label>The prompt stands for several tokens. Each has its own key and value.</Label>
    </Box>
  );
  if (at === 3) return (
    <Box className="max-w-[26em] items-center">
      <Asked />
      <p className="t-small flex gap-[0.4em] text-muted-foreground">{["Your", "lamp", "will"].map((t) => <span key={t} className="rounded border px-[0.4em] line-through">query of “{t}”</span>)}</p>
      <Label>The queries did their job, and are not kept</Label>
      <div {...now(true)}><Store rows={STORED} fresh /></div>
    </Box>
  );
  if (at === 4) return (
    <Box className="max-w-[26em] text-center">
      <Title className="!mb-0">One layer, four heads</Title>
      <div {...now(true)} className="grid grid-cols-4 gap-[0.4em]">
        {[[KEYS.will, VALUES.will], ...OTHER_HEADS].map(([key, value], i) => (
          <Cardlet key={i} ms={i * 150} className="flex flex-col items-center !px-[0.2em]"><b className="font-semibold">head {i + 1}</b><Held name="key" of={key!} /><Held name="value" of={value!} /></Cardlet>
        ))}
      </div>
      <Label>The key and value of “will” in each head: other numbers each time</Label>
    </Box>
  );
  if (at === 5) return (
    <Box className="max-w-[28em] text-center">
      <Title className="!mb-0">One layer of {small.name}, {small.heads} heads</Title>
      <div {...now(true)} className="grid grid-cols-4 gap-[0.4em]">
        {Array.from({ length: small.kv_heads }, (_, i) => (
          <Cardlet key={i} ms={i * 80} className="!px-[0.2em]">
            <span className="t-small block text-muted-foreground">2 queries</span>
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

/** The KV cache of one chat as it grows, and the parameters next to it, on one scale of bytes. */
const Growth = () => {
  const full = oneToken * CONTEXT, tall = 90, base = 108;
  const cache = (tall * full) / parameters, top = base - cache;
  return (
    <Box className="max-w-[26em]">
      <svg viewBox="0 0 200 132" role="img" aria-label={`The KV cache of one chat grows to ${gb(full)} GB at ${count(CONTEXT)} tokens. The parameters take ${gb(parameters)} GB.`} className="w-full">
        <path d={`M8 ${base}H128V${top}Z`} className="sc-fade fill-foreground/35" />
        <path d={`M128 ${base - tall - 4}V${base}`} className="stroke-foreground" strokeDasharray="3 2" />
        <rect x={150} y={base - tall} width={34} height={tall} className="sc-fade fill-foreground" style={wait(400)} />
        <path d={`M8 ${base}H192`} className="stroke-muted-foreground" />
        <g fontSize={8.5} textAnchor="middle" className="fill-foreground font-semibold">
          <text x={96} y={top - 3} textAnchor="end">{gb(full)} GB</text>
          <text x={167} y={base - tall - 5}>{gb(parameters)} GB</text>
          <text x={56} y={base + 11}>KV cache of one chat</text>
          <text x={128} y={base + 22}>{count(CONTEXT)} tokens</text>
          <text x={167} y={base + 11}>parameters</text>
        </g>
      </svg>
    </Box>
  );
};

const KeyCells = () => <Cells n={small.head_size} columns={16} />;
const Factor = ({ n, name }: { n: string; name: string }) => (
  <span className="flex flex-col items-center max-[599px]:flex-row max-[599px]:items-baseline max-[599px]:gap-[0.5em]"><b className="text-[1.3em] font-semibold tabular-nums">{n}</b><span className="t-small text-muted-foreground">{name}</span></span>
);
const Times = () => <span aria-label="times">×</span>;

export function RunningBytes({ at }: { at: number }) {
  if (at === 0) return (
    <Box className="max-w-[24em] items-center text-center">
      <Title className="!mb-0">One key</Title>
      <div {...now(true)}><KeyCells /></div>
      <p><b className="font-semibold">{small.head_size} numbers</b> × 2 bytes = <b className="font-semibold">{oneKey} bytes</b></p>
      <Label>{small.name}: {small.layers} layers, {small.kv_heads} key-value heads in each</Label>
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
      <div {...now(true)} className="flex flex-wrap items-start justify-center gap-[0.45em] text-center max-[599px]:flex-col max-[599px]:items-center max-[599px]:gap-0">
        {[["2", "key, value"], [String(small.layers), "layers"], [String(small.kv_heads), "kv heads"], [String(small.head_size), "numbers"], ["2", "bytes"], [count(CHAT), "tokens"]].map(([n, name], i) => (
          <span key={name} className="flex items-start gap-[0.45em]">{i ? <Times /> : null}<Factor n={n!} name={name!} /></span>
        ))}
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
      <Label>1 MiB = 1,048,576 bytes</Label>
    </Box>
  );
  if (at === 7) return <Growth />;
  if (at === 8) return (
    <Box className="max-w-[26em] items-center text-center">
      <p className="t-small text-muted-foreground">Places in a text, from the first to the last</p>
      <div {...now(true)} aria-hidden="true" className="grid w-full grid-cols-12 gap-[0.2em]">
        {Array.from({ length: 24 }, (_, i) => <i key={i} className={cn("sc-fade block h-[1.6em] rounded-[3px]", i < 16 ? "bg-foreground/60" : "border-[1.5px] border-dashed border-muted-foreground")} style={wait(i * 25)} />)}
      </div>
      <p className="flex items-center gap-[0.4em]"><i aria-hidden="true" className="size-[0.85em] rounded-[2px] bg-foreground/60" />seen in training: the context window stays in here</p>
      <p className="flex items-center gap-[0.4em]"><i aria-hidden="true" className="size-[0.85em] rounded-[2px] border-[1.5px] border-dashed border-muted-foreground" />never seen in training</p>
      <Say tone="bad" ms={700}>with much longer texts, it can fail badly</Say>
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
const FILL = { parameters: "bg-foreground text-background", free: "", caches: "bg-foreground/20", other: "border-l-[1.5px] border-muted-foreground" };
const SWATCH = { ...FILL, free: "border border-muted-foreground", other: "border border-muted-foreground" };
const Memory = ({ parts, of = RAM, title, over, freed }: { parts: Part[]; of?: number; title?: string; over?: { name: string; bytes: number }; freed?: boolean }) => (
  <div>
    {title ? <p className="mb-[0.3em] text-center font-semibold">{title}</p> : null}
    {over ? (
      <div className="mb-[0.2em] text-center" style={{ width: `${(100 * over.bytes) / of}%` }}>
        <p className="t-small">{over.name}</p>
        <span aria-hidden="true" className="block h-[0.45em] border-x-[1.5px] border-t-[1.5px] border-foreground" />
      </div>
    ) : null}
    <div className="flex h-[3em] w-full overflow-hidden rounded-lg border-[1.5px] border-muted-foreground">
      {parts.map((p) => (
        <span key={p.name} className={cn("sc-bar flex gap-px", p.blocks ? "" : FILL[p.kind])} style={{ width: `${(100 * p.bytes) / of}%` }}>
          {p.blocks ? Array.from({ length: p.blocks }, (_, i) => <i key={i} className={cn("sc-fade flex-1", i === p.out ? "" : FILL.caches)} style={wait(300 + i * 25)} />) : null}
        </span>
      ))}
    </div>
    {freed ? <p className="t-small text-right font-semibold">freed ↑</p> : null}
    <ul className="t-small mt-[0.4em] flex flex-wrap gap-x-[1em] gap-y-[0.2em]">
      {parts.filter((p) => p.name).map((p) => <li key={p.name} className="flex items-center gap-[0.35em]"><i aria-hidden="true" className={cn("size-[0.85em] rounded-[2px]", SWATCH[p.kind])} />{p.name}</li>)}
    </ul>
  </div>
);
const PARAMS: Part = { name: `parameters ${gb(parameters)} GB`, bytes: parameters, kind: "parameters" };
const KEPT: Part = { name: `kept free ${gb(SPARE, 0)} GB`, bytes: SPARE, kind: "free" };
const CHATS = Math.floor(room / oneChat);
const FILLED: Part[] = [PARAMS, KEPT, { name: `${CHATS} chats, ${gb(oneChat)} GB each`, bytes: room, kind: "caches", blocks: CHATS }];
const GPU = { name: `the GPU may use ${gb(gpuBytes, 1)} GB`, bytes: gpuBytes };
const OTHERS: Part = { name: "other programs", bytes: RAM - gpuBytes, kind: "other" };
/** Two chats with the same start: it is kept once. */
const Shared = () => (
  <div className="t-small grid grid-cols-[1fr_1fr] items-center gap-[0.3em] text-center">
    <span className="row-span-2 self-stretch content-center rounded border border-dashed border-muted-foreground bg-foreground/10 px-[0.3em]">the same start, kept once</span>
    {[1, 2].map((i) => <span key={i} className="rounded border bg-card px-[0.3em]">chat {i}, its own text</span>)}
  </div>
);
const Experts = ({ lit }: { lit: number[] }) => (
  <div className="grid grid-cols-4 gap-[0.35em] text-center">
    {Array.from({ length: 8 }, (_, i) => <Cardlet key={i} ms={i * 60} on={lit.includes(i)} className={cn("t-small !px-[0.2em]", lit.includes(i) && "bg-accent font-semibold")}>part {i + 1}</Cardlet>)}
  </div>
);

export function RunningFit({ at }: { at: number }) {
  const box = "max-w-[28em]";
  if (at === 7) return (
    <Box className={cn(box, "text-center")}>
      <Title className="!mb-0">Numbers in the file</Title>
      <div {...now(true)} aria-hidden="true" className="flex h-[2.6em] w-full gap-px">
        <i className="sc-bar block rounded-l-[3px] bg-foreground" style={{ width: `${(100 * UNIQUE) / small.parameters}%` }} />
        <i className="sc-bar block flex-1 rounded-r-[3px] border-[1.5px] border-dashed border-foreground bg-foreground/20" style={wait(400)} />
      </div>
      <p className="flex items-center justify-center gap-[0.4em]"><i aria-hidden="true" className="size-[0.85em] rounded-[2px] bg-foreground" />parameters: {(UNIQUE / 1e9).toFixed(2)} billion</p>
      <p className="flex items-center justify-center gap-[0.4em]"><i aria-hidden="true" className="size-[0.85em] rounded-[2px] border-[1.5px] border-dashed border-foreground bg-foreground/20" />token embedding table, once more: {(TABLE / 1e9).toFixed(2)} billion</p>
      <p className="font-semibold">stored: {(small.parameters / 1e9).toFixed(2)} billion numbers</p>
    </Box>
  );
  if (at === 0) return <Box className={box}><Memory title="Memory" parts={[PARAMS, { name: "free", bytes: RAM - parameters, kind: "free" }]} /><Label>One time for all chats</Label></Box>;
  if (at === 1) return <Box className={box}><Memory title={`Memory: ${gb(RAM, 0)} GB`} parts={[PARAMS, KEPT, { name: `for KV caches ${gb(room)} GB`, bytes: room, kind: "caches" }]} /></Box>;
  if (at === 2) return (
    <Box className={box}>
      <Memory title={`Memory: ${gb(RAM, 0)} GB`} parts={FILLED} />
      <Label>One block is the KV cache of one chat</Label>
      <div {...now(true)}><Shared /></div>
    </Box>
  );
  if (at === 3) return (
    <Box className={cn(box, "items-stretch")}>
      <div {...now(true)} className="flex flex-col items-center gap-[0.3em]">
        <p className="flex items-center gap-[0.4em] font-semibold"><CpuIcon aria-hidden="true" className="size-[1.3em]" />GPU: many calculations at once</p>
        <Cells n={96} columns={24} />
        <Label>Each square calculates</Label>
      </div>
      <Memory title={`Memory of the GPU: ${gb(RAM, 0)} GB`} parts={FILLED} />
    </Box>
  );
  if (at === 4) return <Box className={box}><Memory title={`Our laptop: ${gb(RAM, 0)} GB`} over={GPU} parts={[{ name: "", bytes: gpuBytes, kind: "free" }, OTHERS]} /></Box>;
  if (at === 5) return (
    <Box className={box}>
      <Memory title={`Our laptop: ${gb(RAM, 0)} GB`} over={GPU} parts={[PARAMS, { name: `${gpuChats} chats`, bytes: gpuBytes - parameters, kind: "caches", blocks: gpuChats }, OTHERS]} />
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
/** At the first wrong guess, the large model gives its own token in that place. */
const OWN = "be";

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
          <div {...now(true)} className="flex items-start gap-[0.8em]">
            {GUESSES.map(([t, ok], i) => (
              <span key={t} className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(i * 250)}>
                <span className={cn(!ok && "line-through opacity-60")}><Tok t={t} on={ok} /></span>
                <b className="t-small font-semibold">{ok ? "kept" : "wrong"}</b>
                {ok ? null : <><Down /><Tok t={OWN} on /><span className="t-small">from the large model</span></>}
              </span>
            ))}
          </div>
          <Label>Three tokens from one pass of the large model</Label>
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
      <p {...now(true)} className="t-small text-center">↑ 4-bit: {bitsOfFile.toFixed(2)} bits for each stored number, on average</p>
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
  if (at === 3) {
    const longest = fileBytes[0]! + restBytes;
    return (
      <Box className={box}>
        <Title className="!mb-0">Say the rest takes the same time in both</Title>
        {[["16-bit", fileBytes[0]!], ["4-bit", fileBytes[2]!]].map(([name, read], i) => (
          <div key={name} {...now(i === 1)} className="sc-in grid grid-cols-[4em_1fr] items-center gap-[0.6em]" style={wait(i * 300)}>
            <b className="font-semibold">{name}</b>
            <span aria-hidden="true" className="flex h-[1.4em] gap-px">
              <i className="block rounded-[3px] bg-foreground" style={{ width: `${(100 * Number(read)) / longest}%` }} />
              <i className="block rounded-[3px] bg-foreground/20" style={{ width: `${(100 * restBytes) / longest}%` }} />
            </span>
          </div>
        ))}
        <p className="t-small flex flex-wrap justify-center gap-x-[1em] text-muted-foreground">
          <span className="flex items-center gap-[0.35em]"><i aria-hidden="true" className="size-[0.85em] rounded-[2px] bg-foreground" />read the file</span>
          <span className="flex items-center gap-[0.35em]"><i aria-hidden="true" className="size-[0.85em] rounded-[2px] bg-foreground/20" />calculation and KV cache</span>
        </p>
        <Label>Time for one token: a simple model, not a measurement</Label>
      </Box>
    );
  }
  if (at === 4) {
    const ratio = (PREFILL[0]! + PREFILL[1]!) / 2;
    return (
      <Box className={box}>
        <Title className="!mb-0">Prefill speed, 16-bit file as 1</Title>
        <Bars label="4.5em" room="6.5em" rows={[{ label: "16-bit", value: 1, text: "1" }, { label: "4-bit", value: ratio, text: span(PREFILL, 1) }]} />
      </Box>
    );
  }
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
      <Bars label="4.5em" room="3em" track rows={[{ label: "8-bit", value: CHANGED.q8_0 / places, text: String(CHANGED.q8_0) }, { label: "4-bit", value: CHANGED.q4_K_M / places, text: String(CHANGED.q4_K_M), strong: true }]} />
      <Note>Each frame: all {count(places)} places.</Note>
      <p {...now(true)} className="text-center">The real next token got a lower probability with 4 bits, on average</p>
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
interface Run { name: string; from: number; for: number; chat?: string; empty?: boolean }
const Gantt = ({ rows, note }: { rows: Run[][]; note?: ReactNode }) => (
  <div>
    <ul className="flex flex-col gap-[0.35em]">
      {rows.map((runs, i) => (
        <li key={i} className="grid grid-cols-[4.5em_1fr] items-center gap-[0.5em]">
          <span className="t-small font-medium">{runs[0]!.name}</span>
          <span className="relative block h-[1.6em]">
            {runs.map((r) => <i key={r.from} className={cn("sc-bar t-small absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-[3px] not-italic", r.empty ? "border text-muted-foreground" : "bg-foreground text-background")} style={{ left: `${r.from}%`, width: `calc(${r.for}% - 2px)`, ...wait(r.from * 8) }}>{r.chat}</i>)}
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
/** Lengths are shares of the longest chat. A chat has the same length with both ways of batching. */
const STARTED = [["A", 95, ""], ["B", 35, "E"], ["C", 60, "G"], ["D", 45, "F"]] as const;
const NEXT = { E: 45, F: 45, G: 35 } as const;
const PLACES = (moving: boolean): Run[][] => STARTED.map(([chat, length, next], i) => {
  const name = `Place ${i + 1}`;
  const first: Run = { name, from: 0, for: length, chat };
  if (!next) return [first];
  return [first, moving ? { name, from: length, for: NEXT[next], chat: next } : { name, from: length, for: 95 - length, chat: "empty", empty: true }];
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
      <Label>In training, a batch: many guesses. Here: many chats.</Label>
    </Box>
  );
  return (
    <Box className={box}>
      <Title className="!mb-0">{at === 3 ? "Static batching" : "Continuous batching"}</Title>
      <div {...now(true)}><Gantt rows={PLACES(at === 4)} /></div>
      <Label>{at === 3 ? "A, B, C, D are chats. A place stays empty until the longest chat ends." : "E, F and G move in as soon as B, D and C end."}</Label>
    </Box>
  );
}

const centre = (list: number[]) => (Math.min(...list) + Math.max(...list)) / 2;
const Wait = ({ who, queue, batch }: { who: string; queue: number[]; batch: number[] }) => {
  const longest = centre(batches.map((b) => b.queue));
  return (
    <Box className="max-w-[30em]">
      <Title className="!mb-0">{who}: seconds to its first token</Title>
      <Bars label="4.5em" room="5.5em" rows={[{ label: "Queue", value: centre(queue) / longest, text: span(queue, queue[0]! < 2 ? 1 : 0), tone: "quiet" }, { label: "Batch", value: centre(batch) / longest, text: span(batch, 1), strong: true }]} />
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
      <div {...now(true)} className="grid grid-cols-[1fr_auto_1fr] items-center gap-[0.5em] text-center">
        <Cardlet ms={0}>read the four prompts</Cardlet>
        <Arrow />
        <Cardlet ms={300}>write the four answers</Cardlet>
      </div>
      <Label>The total counts the whole time, so both parts</Label>
    </Box>
  );
  if (at === 2) return <Wait who="The fourth chat" queue={batches.map((b) => b.queue)} batch={batches.map((b) => b.batch)} />;
  if (at === 3) return <Wait who="The first chat" queue={batches.map((b) => b.queueFirst)} batch={batches.map((b) => b.batchFirst)} />;
  const paused = at === 5;
  return (
    <Box className="max-w-[28em]">
      <Memory title={`Memory: ${gb(RAM, 0)} GB`} parts={[PARAMS, KEPT, { name: "KV caches", bytes: room, kind: "caches", blocks: CHATS, out: paused ? CHATS - 1 : undefined }]} freed={paused} />
      <div {...now(true)} className="flex justify-end">
        <Cardlet ms={600} on className="text-center">{paused ? <><b className="font-semibold">one chat is paused</b><Label>its cache is computed again later, or comes back from other memory</Label></> : <><b className="font-semibold">a new chat waits</b><Label>no room for its cache</Label></>}</Cardlet>
      </div>
    </Box>
  );
}
