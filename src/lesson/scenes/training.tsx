import { cn } from "@/lib/utils";
import { Named, Part, Table } from "./inside";
import { Ask, Bars, Frame, Mark, Mini, Note, now, Paper, Reply, Say, Ticks, Title, wait, range } from "./shapes";
import { Tok } from "./tokens";
import { BEFORE, BEST_EPOCH, BLIND, EPOCHS, FEW, KEPT, KEPT_PAGES, LAST, LM_END, LM_KEPT, LM_TRAIN, MANY, MANY_HIGH, MANY_LOW, LESSON_TOKENS, PAGE_TOKENS, PAGES, PARAMETERS, SMALL_BLIND, SMALL_VOCABULARY, STEPS_LM, TRAIN, VOCABULARY } from "./training.data";
import { Box, Chart, Col, Down, Losses, one, Right, Start, two, WIDE } from "./training-parts";

const count = (x: number) => x.toLocaleString("en-US");

/** The layers of the transformer, each with a table of parameters. */
const Layers = ({ title }: { title?: string }) => (
  <Frame name={title ?? "Transformer"} className="w-full max-w-[17em] text-center [&>p]:justify-center">
    <div className="flex flex-col gap-[0.35em]">
      {["last layer", "⋮", "layer 1"].map((name, i) => name === "⋮" ? <span key={name} className="text-muted-foreground">⋮</span> : <p key={name} className="sc-fade flex items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.2em]" style={wait(i * 150)}><b>{name}</b><Table seed={i + 1} /></p>)}
    </div>
  </Frame>
);

export function TrNoise({ at }: { at: number }) {
  if (at === 0) return <Col><Layers title="A new transformer" /><Note>random numbers in every table</Note></Col>;
  if (at === 1) {
    return (
      <Col className="!gap-[0.35em]">
        <Start />
        <Down />
        <Layers />
        <Down />
        <div {...now(true)} className="w-full"><Named name="what the new model wrote, before any training"><Reply className="mx-auto max-w-full break-all">{BEFORE}</Reply></Named></div>
      </Col>
    );
  }
  return (
    <Col>
      <div className="flex gap-[0.6em]">{[2, 5, 7].map((seed) => <Table key={seed} seed={seed} />)}<span className="self-center text-muted-foreground">⋯</span></div>
      <p className="font-semibold">about {PARAMETERS} parameters</p>
      <Down />
      <p className="sc-in text-[2.4em] leading-none font-semibold" style={wait(300)}>?</p>
      <Note>where do good numbers come from?</Note>
    </Col>
  );
}

const SENTENCE = ["Your", "lamp", "will", "arrive", "on", "Monday."];
/** The sentence with the first `open` words shown. The next one is the answer when `answer` is true, and all later ones are hidden. */
const Sentence = ({ open, answer, small }: { open: number; answer?: boolean; small?: boolean }) => (
  <div className={cn("flex flex-wrap items-center justify-center gap-[0.25em]", small && "text-[0.85em]")}>
    {SENTENCE.map((word, i) => (i < open ? <Tok key={word} t={word} /> : i === open && answer ? <Tok key={word} t={word} on /> : <span key={word} className={cn("block rounded-md border-[1.5px] border-dashed border-muted-foreground", small ? "h-[1.6em] w-[1.6em]" : "h-[1.9em] w-[2.4em]")} role="img" aria-label="hidden" />))}
  </div>
);

export function TrText({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col className="!flex-row items-end justify-center gap-[2em]">
        <Named name="one person writes"><Paper className="text-left" tag="Question">Where is my order?</Paper><Paper className="text-left" tag="Right answer">In My orders.</Paper></Named>
        <Named name="examples still to write">{range(7).map((i) => <span key={i} className="sc-fade block h-[1.4em] w-[6em] rounded border border-dashed border-muted-foreground" style={wait(200 + i * 80)} />)}</Named>
      </Col>
    );
  }
  if (at === 1) return <Col><Sentence open={1} /><Note>shown: “Your”. All later words are hidden.</Note></Col>;
  if (at === 2) {
    return (
      <Col>
        <Sentence open={1} answer />
        <Down />
        <div className="w-full max-w-[18em] text-left">
          <Title className="!mb-[0.3em]">Say the model gives</Title>
          <Bars label="4em" room="3.4em" thick="1.2em" gap="0.35em" step={90} rows={[["order", 0.5], ["lamp", 0.2], ["box", 0.1]].map(([w, p]) => ({ label: w as string, value: p as number, text: `${(p as number) * 100}%`, tone: w === "lamp" ? "ink" : "quiet", strong: w === "lamp" }))} />
        </div>
        <Note>the text says “lamp”</Note>
      </Col>
    );
  }
  if (at === 3) return <Col><Sentence open={2} answer /><Note>shown: “Your lamp”. The marked word is the right answer.</Note></Col>;
  if (at === 4) {
    return (
      <Col className="gap-[0.35em]">
        {range(5).map((i) => <div key={i} className="sc-in" style={wait(i * 180)}><Sentence open={i + 1} answer small /></div>)}
        <Note>5 exercises. In each, the marked word is the answer.</Note>
      </Col>
    );
  }
  return (
    <Col>
      <div className="grid w-full grid-cols-3 gap-[0.6em]">
        <Named name="a book"><Mini title="Chapter 1" className="w-full text-left" /></Named>
        <Named name="a web page"><Mini title="Help page" className="w-full text-left" /></Named>
        <Named name="code"><Mini title="search.py" className="w-full text-left" /></Named>
      </div>
      <Down />
      <Part ms={200}>Model<span className="t-small block font-normal">guesses each next token</span></Part>
      <p className="sc-fade font-semibold" style={wait(500)}>pretraining</p>
    </Col>
  );
}

const Guess = ({ name, p, box }: { name: string; p: number; box?: string }) => (
  <div className="flex flex-col gap-[0.4em] text-left">
    <p className="t-small text-muted-foreground">{name}</p>
    <Bars label="6.4em" room="2.8em" thick="1.2em" gap="0.3em" step={80} rows={[{ label: "right token", value: p, text: `${p * 100}%`, strong: true }, { label: "all others", value: 1 - p, text: `${Math.round((1 - p) * 100)}%`, tone: "quiet" }]} />
    {box === undefined ? null : <p className="sc-in flex items-center gap-[0.5em]" style={wait(400)}><span className="t-small">loss</span><span className={cn("grid min-h-[1.9em] min-w-[3.4em] place-items-center rounded-md border-[1.5px] border-foreground bg-card px-[0.4em] font-semibold", !box && "border-dashed")}>{box}</span></p>}
  </div>
);
const Lit = ({ rows }: { rows: [string, number][] }) => (
  <ul className="flex flex-col gap-[0.2em]">{rows.map(([w, p]) => <li key={w} className={cn("flex justify-between gap-[1em] rounded-md border border-transparent px-[0.5em]", w === "refund" && "border-[1.5px] border-foreground bg-accent font-semibold")}><span>{w}</span><span className="tabular-nums">{p}%</span></li>)}</ul>
);
/** Losses at four places of a text, and their mean. */
const PLACES: [string, number][] = [["Your", 2.3], ["lamp", 0.9], ["will", 1.6], ["arrive", 0.4]];
const MEAN = PLACES.reduce((sum, [, loss]) => sum + loss, 0) / PLACES.length;

export function TrLoss({ at }: { at: number }) {
  const low = one(-Math.log(0.9)), high = one(-Math.log(0.02));
  if (at <= 2) {
    return (
      <Col className="gap-[1.2em]">
        <div className="w-full"><Guess name="Say at one position" p={0.9} box={at === 0 ? undefined : at === 1 ? "" : low} /></div>
        <div className="w-full"><Guess name="at another position" p={0.02} box={at === 0 ? undefined : at === 1 ? "" : high} /></div>
      </Col>
    );
  }
  if (at === 3) {
    return (
      <Col className="!flex-row items-start justify-center gap-[2em]">
        <Named name="one guess"><Lit rows={[["refund", 40], ["return", 50], ["money", 10]]} /></Named>
        <Named name="another guess"><Lit rows={[["refund", 40], ["order", 35], ["lamp", 25]]} /></Named>
      </Col>
    );
  }
  if (at === 4) {
    return (
      <Col>
        <div className="flex justify-center gap-[0.6em]">{PLACES.map(([t, loss], i) => <span key={t} className="sc-in flex flex-col items-center gap-[0.3em]" style={wait(i * 150)}><Tok t={t} /><span className="tabular-nums">{one(loss)}</span></span>)}</div>
        <Note>the loss at each position</Note>
        <Down />
        <p className="sc-in font-semibold" style={wait(700)}>mean: {two(MEAN)}</p>
      </Col>
    );
  }
  return (
    <Col className="gap-[0.6em]">
      <div className="grid w-full grid-cols-2 gap-[1em]">
        <Paper tag="Text A" className="text-left">Your lamp will arrive.<p className="mt-[0.3em] font-semibold">loss 1.2</p></Paper>
        <Paper tag="Text B" className="text-left">for x in range(9):<p className="mt-[0.3em] font-semibold">loss 2.0</p></Paper>
      </div>
      <Say tone="bad" ms={300}>these two can’t be compared</Say>
    </Col>
  );
}

/** Which way each parameter goes: up, down, or not at all. 35 of these 36 move. */
const WAYS = range(36).map((i) => (i === 22 ? "–" : (i * 7) % 11 < 6 ? "↑" : "↓"));
const Moves = ({ rows = 6, only }: { rows?: number; only?: number }) => (
  <span role="img" aria-label="a table of parameters with arrows" className="inline-grid grid-cols-6 gap-[0.15em] rounded-md border bg-card p-[0.3em]">
    {range(rows * 6).map((i) => <i key={i} className={cn("grid size-[1.2em] place-items-center rounded-[0.15em] border not-italic", only !== undefined && Math.floor(i / 6) !== only && "border-dashed")}>{only === undefined || Math.floor(i / 6) === only ? WAYS[i] : ""}</i>)}
  </span>
);
const Guessed = ({ p }: { p: number }) => (
  <Losses label="5em" rows={[["loss", -Math.log(p), undefined, true]]} />
);

export function TrStep({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col>
        <Part>Parameters</Part>
        <span aria-hidden="true" className="sc-fade flex flex-col items-center text-[1.4em] leading-none" style={wait(400)}>↑<span className="t-small">change them</span></span>
        <div className="w-full"><p className="t-small text-left text-muted-foreground">one guess</p><Guessed p={0.2} /></div>
      </Col>
    );
  }
  if (at === 1) return <Col><Moves /><Note>each arrow: the way that lowers the loss. In this picture, 35 of 36 parameters have one.</Note></Col>;
  if (at === 2) {
    return (
      <Col>
        <Moves rows={3} />
        <Down />
        <div className="w-full"><Losses label="7em" rows={[["before the step", -Math.log(0.2)], ["after the step", -Math.log(0.25), undefined, true]]} /></div>
      </Col>
    );
  }
  if (at === 3) {
    return (
      <Col className="gap-[1em]">
        <Note>how far one parameter moves</Note>
        <p className="flex w-full items-center gap-[0.6em]"><span aria-hidden="true" className="w-[25%] border-t-[3px] border-foreground" /><span aria-hidden="true">▶</span><span className="rounded border-[1.5px] border-foreground px-[0.4em] font-semibold">small: keep it so</span></p>
        <p className="flex w-full items-center gap-[0.6em]"><span aria-hidden="true" className="w-[70%] border-t-[3px] border-foreground" /><span aria-hidden="true">▶</span><span className="px-[0.4em]">large</span></p>
      </Col>
    );
  }
  if (at === 4) {
    return (
      <Col className="gap-[1.2em]">
        <div className="w-full"><p className="t-small text-left text-muted-foreground">Say the guess of this step</p><Losses label="6em" rows={[["before", 1.4], ["after", 0.1, undefined, true]]} /></div>
        <div className="w-full"><p className="t-small text-left text-muted-foreground">and a guess for other text</p><Losses label="6em" rows={[["before", 0.9], ["after", 5.2, undefined, true]]} /></div>
      </Col>
    );
  }
  if (at === 5) {
    return (
      <Col>
        <p className="t-small text-muted-foreground">one step takes a batch of guesses</p>
        <div className="flex flex-col gap-[0.25em]">{["Your", "The", "We"].map((t, i) => <span key={t} className="sc-in flex items-center justify-end gap-[0.3em]" style={wait(i * 120)}><Tok t={t} /><Right /><span className="rounded-md border border-dashed border-muted-foreground px-[0.6em]">?</span></span>)}<span className="text-muted-foreground">⋮</span></div>
        <p className="sc-in font-semibold tabular-nums" style={wait(500)}>step 0 → step {count(STEPS_LM)}</p>
      </Col>
    );
  }
  if (at === 6) {
    return (
      <div className={WIDE}>
        <Chart xMax={STEPS_LM} ticks={[0, 500, 1000, STEPS_LM]} xName="training steps" blind={BLIND} lines={[{ points: LM_TRAIN }]}
          tags={[{ x: 60, y: 6.4, text: `blind guess ${one(BLIND)}` }, { x: STEPS_LM, y: LM_END + 0.55, text: `training loss ${one(LM_END)}`, end: true }]} />
      </div>
    );
  }
  if (at === 7) {
    const likely = Math.exp(-LM_END);
    return (
      <Col>
        <div className="w-full text-left">
          <Bars label="8.5em" room="3.4em" thick="1.3em" gap="0.6em" rows={[{ label: `loss ${one(LM_END)}`, value: likely, text: `${Math.round(likely * 100)}%`, strong: true }, { label: "blind guess", value: 1 / VOCABULARY, text: `${(100 / VOCABULARY).toFixed(1)}%`, tone: "quiet" }]} />
        </div>
        <Note>probability of the right token, on a scale to 100%</Note>
      </Col>
    );
  }
  return (
    <Col>
      <Start />
      <Down />
      <Named name={`what the model wrote after all ${count(STEPS_LM)} steps`}><Reply className="max-w-full text-left">{LAST}</Reply></Named>
    </Col>
  );
}

const Pile = ({ name, pages, note, ms }: { name: string; pages: number; note?: string; ms?: number }) => (
  <div className={cn("flex flex-col items-center gap-[0.4em] text-center", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    <span role="img" aria-label={`${pages} pages`} className="flex max-w-[8em] flex-wrap justify-center gap-[0.2em]">{range(pages).map((i) => <i key={i} className="block h-[1.4em] w-[1.05em] rounded-[0.15em] border border-muted-foreground bg-card" />)}</span>
    <span className="t-small font-semibold">{name}</span>
    {note ? <span className="t-small text-muted-foreground">{note}</span> : null}
  </div>
);
/** The row of one token in the table: one number for each possible next token. */
const Row = ({ moved }: { moved?: boolean }) => (
  <table className="border-separate text-center tabular-nums" style={{ borderSpacing: "0.2em" }}>
    <thead><tr><td />{["be", "arrive", "ship", "…"].map((w) => <th key={w} className="t-small px-[0.3em] font-medium">{w}</th>)}</tr></thead>
    <tbody>
      {["lamp", "will", "…"].map((w) => (
        <tr key={w} className={cn(w === "will" && "font-semibold")}>
          <th className="t-small pr-[0.3em] text-right">{w}</th>
          {[0, 1, 2, 3].map((i) => <td key={i} className={cn("min-w-[2.6em] rounded-[0.25em] border bg-card px-[0.3em]", w === "will" && "border-[1.5px] border-foreground")}>{i === 3 ? "…" : moved && w === "will" ? ["↓", "↑", "↓"][i] : 0}</td>)}
        </tr>
      ))}
    </tbody>
  </table>
);
const Old = ({ name, ok }: { name: string; ok: boolean }) => <Named name={name}><span className="w-[7em]"><Ticks list={[ok, ok, ok]} columns={3} /></span></Named>;

export function TrHeart({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col className="!flex-row justify-center gap-[1.2em]">
        <Named name="trained text"><Mini title="Returns" className="w-[9em] text-left" /></Named>
        <Named name="text never seen"><span className="sc-in grid h-[4.2em] w-[9em] place-items-center rounded-lg border-[1.5px] border-dashed border-muted-foreground text-[1.3em] font-semibold" style={wait(300)}>?</span></Named>
      </Col>
    );
  }
  if (at === 1) return <Col className="!flex-row justify-center gap-[2em]"><Old name="old exams" ok /><Old name="a new exam" ok={false} /></Col>;
  if (at === 2) {
    return (
      <Col className="!flex-row items-start justify-center gap-[2.5em]">
        <Pile name="trains the model" pages={PAGES} note="its loss: training loss" />
        <Pile name="kept aside" pages={KEPT_PAGES} note="its loss: validation loss" ms={250} />
      </Col>
    );
  }
  if (at === 3) {
    const page = (tag: string, last: string) => <Paper tag={tag} className="w-full text-left">The lamp ships on <Mark>{last}</Mark>.</Paper>;
    return (
      <Col className="max-w-[18em] gap-[0.5em]">
        {page("in the training text", "Monday")}
        {page("kept aside: the same page", "Monday")}
        {page("kept aside: a near copy", "Friday")}
        <Say tone="bad" ms={400}>take both out of one pile</Say>
      </Col>
    );
  }
  if (at === 4) return <Col><Row moved /><Note>the row of “will”: a training step moves its numbers</Note></Col>;
  if (at === 5) {
    return (
      <Col>
        <Row />
        <Down />
        <div className="w-full max-w-[16em] text-left"><Bars label="4em" room="3em" thick="1em" gap="0.3em" step={80} rows={["be", "arrive", "ship"].map((w) => ({ label: w, value: 0.25, text: "same", tone: "quiet" }))} /></div>
        <Note>all 0, so all next tokens get the same probability</Note>
      </Col>
    );
  }
  if (at === 6) {
    return (
      <Col className="!flex-row items-start justify-center gap-[2.5em]">
        <div className="flex flex-col items-center gap-[0.5em]"><Pile name="train" pages={PAGES} /><p className="sc-in rounded-full border-[1.5px] border-foreground px-[0.8em] font-semibold" style={wait(300)}>↻ 1 epoch</p></div>
        <Pile name="kept aside" pages={KEPT_PAGES} />
      </Col>
    );
  }
  return (
    <Col>
      <Losses label="10em" rows={[[`blind, ${SMALL_VOCABULARY} tokens`, SMALL_BLIND, undefined, true], [`blind, ${VOCABULARY} tokens`, BLIND]]} />
    </Col>
  );
}

/** The curves of the small table, one epoch after the other. */
const Curves = ({ mark }: { mark?: boolean }) => (
  <Chart xMax={EPOCHS} ticks={[0, 10, 20, EPOCHS]} xName="epochs" blind={SMALL_BLIND} lines={[{ points: TRAIN }, { points: KEPT, dashed: true }]}
    dot={mark ? [BEST_EPOCH, KEPT[BEST_EPOCH]![1]!] : undefined}
    tags={[{ x: 9, y: 6.15, text: `blind guess ${one(SMALL_BLIND)}` }, { x: EPOCHS, y: 4.9, text: "validation loss (dashed)", end: true }, { x: EPOCHS, y: 2.3, text: "training loss", end: true }, ...(mark ? [{ x: BEST_EPOCH, y: 3.7, text: `lowest: epoch ${BEST_EPOCH}` }] : [])]} />
);

export function TrOver({ at }: { at: number }) {
  if (at === 0 || at === 6) return <div className={WIDE}><Curves /></div>;
  if (at === 1) {
    const rows = (p: [number, number]) => [{ label: "arrive", value: p[0], text: `${p[0] * 100}%`, strong: true }, { label: "be", value: p[1], text: `${p[1] * 100}%`, tone: "quiet" as const }];
    return (
      <Col className="gap-[1em]">
        <div className="w-full text-left"><p className="t-small mb-[0.3em] text-muted-foreground">Say the table after “will”, on its own pages</p><Bars label="4em" room="3em" thick="1.2em" gap="0.3em" rows={rows([0.98, 0.02])} /></div>
        <Down />
        <p className="sc-in flex flex-wrap items-center justify-center gap-[0.4em]" style={wait(400)}><span className="t-small text-muted-foreground">a new page says</span><Tok t="will" /><Tok t="be" on /></p>
        <p className="sc-in font-semibold" style={wait(600)}>loss −ln 0.02 = {one(-Math.log(0.02))}</p>
      </Col>
    );
  }
  if (at === 2) return <div className={WIDE}><Curves mark /></div>;
  if (at === 3) {
    return (
      <Col className="!flex-row flex-wrap items-start justify-center gap-[1.4em]">
        <Pile name="training" pages={PAGES} note="takes the steps" />
        <Pile name="validation" pages={KEPT_PAGES} note="choose the epoch" ms={150} />
        <Pile name="test set" pages={KEPT_PAGES} note="once, at the end" ms={300} />
      </Col>
    );
  }
  if (at === 4) {
    return (
      <Col className="gap-[1em]">
        <p className="t-small text-muted-foreground">trains the model, in tokens</p>
        <div className="w-full text-left"><Bars label="8em" room="4.2em" thick="1.2em" gap="0.45em" rows={[{ label: "help pages", value: PAGE_TOKENS / LESSON_TOKENS, text: count(PAGE_TOKENS), tone: "quiet" }, { label: "added: lessons on search", value: 1, text: count(LESSON_TOKENS), strong: true }]} /></div>
        <div className="w-full border-t pt-[0.8em]"><Pile name="kept aside: the same pages" pages={KEPT_PAGES} /></div>
      </Col>
    );
  }
  if (at === 5) {
    return <Col><Losses label="10em" rows={[["pages alone", FEW], ["pages and lessons", MANY, `${one(MANY_LOW)} to ${one(MANY_HIGH)}`, true]]} /></Col>;
  }
  return (
    <Col>
      <div className="w-full">
        <Chart xMax={500} ticks={[0, 250, 500]} xName="training steps" lines={[{ points: LM_KEPT.slice(0, 6), dashed: true }]} tags={[{ x: 500, y: 4.6, text: "a good validation loss", end: true }]} />
      </div>
      <Named name="and still, a passage learned by heart, written out"><Reply tone="bad">Say: “The door code is 4471.”</Reply></Named>
    </Col>
  );
}

const Box4 = ({ children }: { children: string }) => <Part ms={200}>{children}</Part>;
export function TrBase({ at }: { at: number }) {
  if (at === 0) return <Col><Ask>How do I return a lamp?</Ask><Down /><Box4>Base model</Box4></Col>;
  if (at === 1) {
    return (
      <Col>
        <Ask>How do I return a lamp?</Ask>
        <Down />
        <Box4>Base model</Box4>
        <Down />
        <Named name="Say it continues like this"><Reply>How long do I have to return it? Who pays for the shipping?</Reply></Named>
      </Col>
    );
  }
  if (at === 2) return <Col className="gap-[0.5em]"><Box4>Base model</Box4><Down /><Box className="border-dashed">more training, on other text</Box><Down /><Box on ms={400}>Assistant</Box></Col>;
  return (
    <Col className="gap-[1em]">
      <div className="relative w-full pt-[2em] pb-[3em]">
        <div className="flex items-center">
          <span aria-hidden="true" className="h-[0.7em] w-[62%] rounded-l-full bg-foreground/35" />
          <span aria-hidden="true" className="h-[1.8em] border-l-[3px] border-foreground" />
          <span aria-hidden="true" className="flex-1 border-t-[2px] border-dashed border-muted-foreground" /><span aria-hidden="true">▶</span>
        </div>
        <p className="t-small absolute top-0 left-0 text-muted-foreground">{at >= 4 ? "pretraining text of Llama 3.1" : "pretraining text"}</p>
        <p className="t-small absolute top-0 right-0 text-muted-foreground">time</p>
        <p className="t-small absolute bottom-0 left-[62%] -translate-x-1/2 text-center font-semibold whitespace-nowrap">{at >= 4 ? <span className="block">December 2023</span> : null}<span className="block">knowledge cut-off</span></p>
      </div>
      {at >= 4 ? <Paper tag="last week" className="self-end text-left">New price list</Paper> : null}
      {at === 5 ? <><Down /><Frame id="prompt" className="w-full max-w-[18em]"><Paper tag="in the prompt" className="text-left">New price list</Paper></Frame></> : null}
    </Col>
  );
}

const STAGES = ["Your lamp will ?", "probabilities", "loss", "step", "base model"];
const LIT = [[0], [1, 2], [3], [], [4]];
/** One exercise through the whole loop. */
export function TrWhole({ at }: { at: number }) {
  return (
    <div className={cn(WIDE, "flex max-w-[34em] flex-col items-center gap-[0.5em] text-center")}>
      <ol className="flex w-full flex-col items-center gap-[0.3em] min-[900px]:flex-row min-[900px]:justify-center">
        {STAGES.map((name, i) => (
          <li key={name} className="flex flex-col items-center gap-[0.3em] min-[900px]:flex-row">
            {i ? <span aria-hidden="true" className="text-muted-foreground max-[899px]:rotate-90">→</span> : null}
            <span {...now(LIT[at]![0] === i)} className={cn("rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.25em] whitespace-nowrap", LIT[at]!.includes(i) && "border-[2.5px] border-foreground bg-accent font-semibold")}>{name}</span>
          </li>
        ))}
      </ol>
      {at === 1 ? <Note>the text says “arrive”</Note> : null}
      {at === 2 ? (
        <div className="sc-in flex w-full flex-col items-center gap-[0.2em]">
          <div aria-hidden="true" className="relative h-[1.2em] w-[64%] rounded-b-lg border-x-[2px] border-b-[2px] border-foreground max-[899px]:hidden"><span className="absolute -top-[0.7em] -left-[0.55em] leading-none">▲</span></div>
          <p className="font-semibold">↻ from “step” back to the text, for the next place</p>
        </div>
      ) : null}
      {at === 3 ? (
        <div className="sc-in flex flex-wrap items-center justify-center gap-[1.5em]" style={wait(200)}>
          <Pile name="kept aside" pages={KEPT_PAGES} note="watch its loss" />
          <div className="rounded-lg border border-dashed border-muted-foreground px-[0.8em] py-[0.4em]"><b>large pretraining</b><span className="t-small block">a fixed number of steps</span></div>
        </div>
      ) : null}
      {at === 4 ? <Note>its text ends at the knowledge cut-off</Note> : null}
    </div>
  );
}
