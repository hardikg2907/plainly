import { BanIcon, CheckIcon, LockIcon, MinusIcon, PlusIcon, RotateCwIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Down, Right, Sheet } from "./parts";
import { Answer, Box, CHANGED_LOOK, Chip, Col, CountBar, Division, Group, Key, Labelled, Legend, LOOK, Message, MiniWall, move, Moves, percent, Prompt, RIGHT_LOOK, Shared, Small, Strong, teamIn, TEAMS, Totals, Wall } from "./prompts-parts";
import { AGAIN, CABLE, CHANGES, CHARGER, COUNT, KEYWORDS, LADDER, LOOSE_LEG, MOVED, ORDER_RIGHT, ORDER_TEAMS, ORDER_WALLS, ORDERS, PER_KIND, PROMPT, REPLIES, SAFETY, SAID, SAMPLED, SAMPLED_RIGHT, SCREWS, SECOND_LOOK, SEVEN, SHOWN, SORTER, TEN_KEPT, TEN_REPLY, THREE_REPLY, TRIED, TWICE, WALLS } from "./prompts.data";
import { Bars, Formula, Mark, now, Paper, range, Say, Title, wait } from "./shapes";

/* ---------- the older ways ---------- */
export function PromptsWhy({ at }: { at: number }) {
  if (at === 0) return <Col><Message text={TRIED[1]!.text} /><Down /><Box on>code: which words are in it?</Box></Col>;
  if (at === 1) return (
    <Col>
      <Sheet head={["team", "words"]} rows={SORTER.map(([team, words]) => [team as string, <span key={team as string} className="t-small">{(words as string[]).join(", ")}</span>])} />
      <Small>the first team with a word wins, and “other” gets the rest</Small>
    </Col>
  );
  if (at === 2) return <Col><Totals rows={[["short prompt", LADDER.form.right], ["word sorter", KEYWORDS.right, true], ["full prompt", LADDER.full.right]]} /></Col>;
  if (at === 3) {
    const [start, end] = CABLE.text.split("smoking");
    return (
      <Col>
        <Message text={<>{start}<Mark>smoking</Mark>{end}</>} />
        <p className="t-small">the list has <Chip>smoke</Chip></p>
        <Answer text={KEYWORDS.cable} tone="bad" label="the sorter" />
      </Col>
    );
  }
  if (at === 4) return (
    <Col className="!gap-[0.35em]">
      {[TRIED[0]!, CHARGER, SCREWS].map((m) => <Labelled key={m.text} text={m.text} team={m.team} />)}
      <Down />
      <Box on ms={300}>classifier</Box>
      <Down ms={500} />
      <p className="t-small flex items-center gap-[0.5em]">a new message<Right /><Chip on ms={700}>a label</Chip></p>
    </Col>
  );
  if (at === 5) return (
    <Col>
      <div aria-hidden="true" className="grid w-full grid-cols-4 gap-[0.3em]">{range(28).map((i) => <span key={i} className="sc-in flex flex-col gap-[0.15em] rounded border bg-card p-[0.25em]" style={wait(i * 20)}><i className="block h-[2px] bg-track" /><i className="block h-[2px] w-2/3 bg-track" /><b className="t-small leading-none font-semibold">{TEAMS[(i * 5 + (i >> 2)) % 6]}</b></span>)}</div>
      <Small>a person wrote each label</Small>
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      {([["word list", "first: a person writes the words"], ["classifier", "first: a person labels many messages"], ["prompt", "first: instructions, and labels for the test set"]] as const).map(([name, needs], i) => (
        <div key={name} {...now(i === 2)} className={cn("sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.35em] text-left", i === 2 && "border-[1.5px] border-foreground")} style={wait(i * 300)}>
          <p className="font-semibold">{name}</p><p className="t-small">{needs}</p>
        </div>
      ))}
    </Col>
  );
}

/* ---------- what a total hides ---------- */
const Coins = ({ heads, tails }: { heads: number; tails: number }) => (
  <div aria-hidden="true" className="grid grid-cols-10 gap-[0.3em]">
    {range(heads + tails).map((i) => <i key={i} className={cn("sc-drop grid size-[1.7em] place-items-center rounded-full", CHANGED_LOOK)} style={wait(i * 30)}>{i < heads ? <PlusIcon strokeWidth={4} className="size-[65%]" /> : <MinusIcon strokeWidth={4} className="size-[65%]" />}</i>)}
  </div>
);
export function PromptsTotal({ at }: { at: number }) {
  if (at === 0) return <Col><Totals rows={[["short prompt", LADDER.form.right], ["+ team lines", LADDER.teams.right], ["+ rules", LADDER.rules.right], ["+ examples", LADDER.examples.right], ["+ marks", LADDER.full.right, true]]} /></Col>;
  if (at === 1) return <Wall wall={WALLS.teams} before={WALLS.form} title={`Team lines: +${move("form teams").better} and −${move("form teams").worse}`} />;
  if (at === 2) return <Col><Moves most={CHANGES["examples full"].better} rows={[{ name: "adding the rules", ...move("teams rules") }, { name: "adding the marks", ...move("examples full") }]} /></Col>;
  if (at === 3) {
    const { better, worse } = move("rules examples");
    const safety = CHANGES["rules examples"].safetyWorse;
    return (
      <Col>
        <Moves most={better} rows={[{ name: "adding the examples", better, worse }]} />
        <Small className="mt-[0.5em]">the {worse} that got worse</Small>
        <div className="flex w-full items-start justify-center gap-[0.8em]">
          {([["safety", safety], ["other teams", worse - safety]] as const).map(([name, count], group) => (
            <div key={name} className="flex flex-col gap-[0.25em]">
              <div className="flex gap-[0.25em]">{range(count).map((i) => <span key={i} className={cn("sc-in grid size-[2em] place-items-center rounded-[3px]", CHANGED_LOOK)} style={wait(400 + (group * safety + i) * 80)}><MinusIcon aria-hidden="true" strokeWidth={4} className="size-[60%]" /></span>)}</div>
              <p className={cn("t-small border-t-[2px] border-foreground", group === 0 && "font-semibold")}>{name}</p>
            </div>
          ))}
        </div>
        <Strong ms={900}>{safety} of them are about safety</Strong>
      </Col>
    );
  }
  if (at === 4) return (
    <Col>
      <Message text={CHARGER.text} />
      <Answer text={CHARGER.answers.rules} tone="ok" label="with the rules" />
      <Answer text={CHARGER.answers.examples} tone="bad" label="with rules and examples" />
    </Col>
  );
  if (at === 5) return (
    <Col>
      <Message text={SEVEN.text} />
      <Answer text={SEVEN.answers.form} tone="ok" label="short prompt" />
      <Answer text={SEVEN.answers.full} tone="bad" label="full prompt" />
    </Col>
  );
  if (at === 6) return (
    <Col>
      <Title className="!mb-0">{move("teams rules").better + move("teams rules").worse} changed messages as coins</Title>
      <Coins heads={move("teams rules").better} tails={move("teams rules").worse} />
      <p className="t-small">+ better: {move("teams rules").better} · − worse: {move("teams rules").worse}</p>
    </Col>
  );
  if (at === 7) return <Wall wall={WALLS.rules} before={WALLS.teams} title={`${LADDER.teams.right} → ${LADDER.rules.right}: chance?`} />;
  if (at === 8) return (
    <Col>
      <Title className="!mb-0">Messages that need a rule</Title>
      <Group kind="rule" rows={[{ name: `the ${PER_KIND} of the test set`, wall: WALLS.rules, count: `${LADDER.rules.kinds.rule} right` }]} />
      <div className="w-full text-left">
        <p className="t-small">and new ones</p>
        <div aria-hidden="true" className="grid gap-[2px]" style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}>{range(15).map((i) => <i key={i} className="sc-drop grid aspect-square w-full place-items-center rounded-[2px] border border-dashed border-foreground" style={wait(500 + i * 40)} />)}</div>
      </div>
    </Col>
  );
  return (
    <Col>
      <Box on className="w-full"><RotateCwIcon aria-hidden="true" className="mr-[0.4em] inline size-[1.1em] align-[-0.15em]" />the {COUNT}: change, run, repair, again</Box>
      <div className="sc-in flex w-full items-center justify-center gap-[0.5em] rounded-lg border-[1.5px] border-dashed border-foreground px-[0.8em] py-[0.8em] font-semibold" style={wait(500)}><LockIcon aria-hidden="true" className="size-[1.2em]" />kept aside: one test, at the end</div>
    </Col>
  );
}

/* ---------- one team, by hand ---------- */
const HAND = { about: 10, said: 12, both: 8 };
const Grid = ({ right }: { right: number }) => (
  <div aria-hidden="true" className="grid w-[17em] max-w-full grid-cols-10 gap-[2px]">
    {range(100).map((i) => <i key={i} className={cn("sc-fade grid aspect-square place-items-center rounded-[2px]", i < right ? RIGHT_LOOK : LOOK.off)} style={wait(i * 6)}>{i < right ? <CheckIcon strokeWidth={4} className="size-[85%]" /> : <XIcon strokeWidth={2.5} className="size-[70%]" />}</i>)}
  </div>
);
export function PromptsHand({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Message text={CHARGER.text} />
      <p className="self-end text-right"><Say tone="bad">went to repairs: a safety message is missed</Say></p>
      <Message text={TRIED[2]!.text} />
      <p className="self-end text-right"><Say tone="bad">say it went to safety: one too many</Say></p>
    </Col>
  );
  if (at === 1) return <Col><Shared {...HAND} team="safety" /></Col>;
  if (at === 2) return <Col><Shared {...HAND} team="safety" show="recall" /><Division name="recall" top={HAND.both} bottom={HAND.about} ms={500} /></Col>;
  if (at === 3) return <Col><Shared {...HAND} team="safety" show="precision" /><Division name="precision" top={HAND.both} bottom={HAND.said} ms={500} /></Col>;
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">One team: safety</Title>
      <Sheet head={["", "counted from", "share"]} rows={[["recall", `${HAND.about} messages`, `${percent(HAND.both, HAND.about)}%`], ["precision", `${HAND.said} answers`, `${percent(HAND.both, HAND.said)}%`]]} />
    </Col>
  );
  if (at === 5 || at === 6) return (
    <Col>
      <Title className="!mb-0">100 answers, all “safety”</Title>
      <Grid right={10} />
      <Division name="recall" top={10} bottom={10} />
      {at === 6 ? <Division name="precision" top={10} bottom={100} ms={300} /> : null}
    </Col>
  );
  return (
    <Col>
      <Formula say="recall is 8 divided by 10"><mrow><mi>recall</mi><mo>=</mo><mfrac><mn>{HAND.both}</mn><mn>{HAND.about}</mn></mfrac></mrow></Formula>
      <Formula say="precision is 8 divided by 12" ms={300}><mrow><mi>precision</mi><mo>=</mo><mfrac><mn>{HAND.both}</mn><mn>{HAND.said}</mn></mfrac></mrow></Formula>
      <Shared {...HAND} team="safety" />
    </Col>
  );
}

/* ---------- what our model did ---------- */
export function PromptsReal({ at }: { at: number }) {
  const { returns } = LADDER.form, { safety } = LADDER.full;
  if (at === 0) return (
    <Col>
      <Title className="!mb-0">What the {COUNT} answers say</Title>
      <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-[0.6em] gap-y-[0.35em] text-left">
        {[...TEAMS.map((team) => [team, SAID[team as "returns"]] as const), ["none or several", LADDER.form.none + LADDER.form.several] as const].map(([name, count], i) => (
          <Fragment key={name}>
            <span className={cn("t-small font-medium", name === "returns" && "font-semibold")}>{name}</span>
            <CountBar share={count / COUNT} ms={i * 150} quiet={name !== "returns"} />
            <b className="text-right font-semibold tabular-nums">{count}</b>
          </Fragment>
        ))}
      </div>
      <Small>short prompt</Small>
    </Col>
  );
  if (at === 1) return <Col><Shared {...returns} team="returns" /><Division name="recall" top={returns.both} bottom={returns.about} ms={400} /><Division name="precision" top={returns.both} bottom={returns.said} ms={700} /></Col>;
  if (at === 2) return <Col><Small>full prompt</Small><Shared {...safety} team="safety" /><Division name="recall" top={safety.both} bottom={safety.about} ms={400} /><Division name="precision" top={safety.both} bottom={safety.said} ms={700} /></Col>;
  if (at === 3) return (
    <Col>
      <div className="flex w-full items-start gap-[1em]">
        {([["our test set", [...SAFETY].map((v) => v === "1")], ["say a real shop", range(COUNT).map((i) => i % 37 === 5)]] as const).map(([name, marks]) => (
          <div key={name} className="flex min-w-0 flex-1 flex-col gap-[0.35em]">
            <span aria-hidden="true" className="grid grid-cols-10 gap-[2px]">{marks.map((on, i) => <i key={i} className="grid aspect-square place-items-center rounded-[1px] border border-muted-foreground">{on ? <b className="size-[65%] rounded-full bg-foreground" /> : null}</i>)}</span>
            <p className="font-semibold">{name}</p>
            <p className="t-small text-muted-foreground">{marks.filter(Boolean).length} of {COUNT}</p>
          </div>
        ))}
      </div>
      <Small>a dot: a safety message</Small>
    </Col>
  );
  if (at === 4) return <Col><Message text={CHARGER.text} /><Answer text={CHARGER.answers.full} tone="bad" label="full prompt" /></Col>;
  if (at === 5) {
    const [start, end] = CHARGER.text.split("melted");
    return <Col><Message text={<>{start}<Mark>melted</Mark>{end}</>} /><Down ms={300} /><Box on ms={500}>code finds “melt”: safety</Box></Col>;
  }
  if (at === 6) return (
    <Col>
      <div className="flex w-full items-center justify-center gap-[0.5em]"><Box>the model says “safety”</Box><Box>code finds a safety word</Box></div>
      <div className="flex w-full justify-around"><Down /><Down /></div>
      <Box on ms={300}>to safety</Box>
    </Col>
  );
  if (at === 7) return (
    <Col>
      <Title className="!mb-0">The {SECOND_LOOK.about} safety messages</Title>
      {([["model alone", safety.both], ["model or words", SECOND_LOOK.both]] as const).map(([name, found]) => <Found key={name} name={name} found={found} of={SECOND_LOOK.about} />)}
      <Small>the other {COUNT - SECOND_LOOK.about} messages: {SECOND_LOOK.flagged_others} flagged</Small>
    </Col>
  );
  if (at === 8) return (
    <Col>
      <Title className="!mb-0">The {SECOND_LOOK.about} safety messages</Title>
      <Found name="words alone" found={SECOND_LOOK.words} of={SECOND_LOOK.about} />
      <Message text={CABLE.text} />
    </Col>
  );
  return (
    <Col>
      <Small>say a customer writes</Small>
      <Message text={<>My <Mark>fire</Mark>place shelf is crooked.</>} />
      <Answer text="safety" tone="bad" label="the word code" />
    </Col>
  );
}
/** How many of the messages were found, one box for each. */
const Found = ({ name, found, of }: { name: string; found: number; of: number }) => (
  <div className="w-full text-left">
    <p className="t-small flex justify-between"><span>{name}</span><b className="font-semibold">{found} found, {of - found} missed</b></p>
    <div aria-hidden="true" className="grid gap-[2px]" style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}>
      {range(of).map((i) => <i key={i} className={cn("sc-fade grid aspect-square place-items-center rounded-[2px]", i < found ? RIGHT_LOOK : "border border-dashed border-foreground")} style={wait(i * 20)}>{i < found ? <CheckIcon strokeWidth={4} className="size-[80%]" /> : null}</i>)}
    </div>
  </div>
);

/* ---------- the order of the examples ---------- */
const ORDER_NAMES = PROMPT.examples.map(([team]) => team!);
export function PromptsOrder({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.3em]">
      {PROMPT.examples.map(([team, text], i) => (
        <div key={text} className="sc-in flex w-full items-center gap-[0.6em] rounded-lg border bg-card px-[0.6em] py-[0.25em] text-left" style={wait(i * 120)}>
          <b className="font-semibold">{i + 1}</b><span className="t-small min-w-0 flex-1">{text}</span><Chip>{team}</Chip>
        </div>
      ))}
    </Col>
  );
  return (
    <Col>
      <div className="grid w-full grid-cols-3 gap-[0.5em]">
        {([["in the prompt", ORDER_NAMES], ["moved by one", [...ORDER_NAMES.slice(1), ORDER_NAMES[0]!]], ["turned round", [...ORDER_NAMES].reverse()]] as const).map(([name, order], k) => (
          <div key={name} className="sc-in flex flex-col gap-[0.25em]" style={wait(k * 300)}>
            <p className="t-small text-muted-foreground">{name}</p>
            {order.map((team) => <span key={team} className="t-small rounded border bg-card">{team}</span>)}
          </div>
        ))}
      </div>
      <Strong className="text-[1.6em] leading-none" ms={900}>?</Strong>
    </Col>
  );
}

const OrderList = ({ teams }: { teams: string[] }) => <p className="t-small text-muted-foreground">{teams.map((team, i) => `${i + 1}\u00a0${team}`).join(", ")}</p>;
export function PromptsShuffled({ at }: { at: number }) {
  if (at === 0) return <Wall wall={WALLS.full} moved={MOVED.orders} title={`${ORDER_RIGHT.low} to ${ORDER_RIGHT.high} right, ${ORDERS.changed} change`} />;
  if (at === 1) return (
    <Col>
      <Small>the six examples in each order, by team</Small>
      <div className="flex w-full items-start gap-[0.8em]">
        <MiniWall wall={ORDER_WALLS.low} name={`lowest: ${ORDER_RIGHT.low}`} head={<OrderList teams={ORDER_TEAMS.low} />} />
        <MiniWall wall={ORDER_WALLS.high} name={`highest: ${ORDER_RIGHT.high}`} head={<OrderList teams={ORDER_TEAMS.high} />} />
      </div>
      <Legend />
    </Col>
  );
  if (at === 2) return <Wall wall={ORDER_WALLS.high} before={ORDER_WALLS.low} title={`${ORDER_RIGHT.low} → ${ORDER_RIGHT.high}: +${ORDERS.between.better} and −${ORDERS.between.worse}`} />;
  if (at === 3) return <Wall wall={WALLS.full} moved={MOVED.full} title={`Same order, ${AGAIN.fullRuns} runs: ${AGAIN.full} differs`} />;
  return (
    <Col>
      <Prompt title="one order, kept in your code" parts={["task", "teams", "rules", "form", "examples", "marks", "message"]} lines lit="examples" content={{ examples: ORDER_NAMES.map((team, i) => `${i + 1}. ${team}`).join(", ") }} />
      <Box ms={400}>+ the test set</Box>
    </Col>
  );
}

/* ---------- many rules ---------- */
const RuleLine = ({ children, gone, kept, ms }: { children: ReactNode; gone?: boolean; kept?: boolean; ms?: number }) => (
  <div className={cn("t-small flex w-full items-start gap-[0.5em] rounded border bg-card px-[0.6em] py-[0.05em] text-left", gone && "text-muted-foreground line-through", kept === false && "border-[1.5px] border-foreground bg-accent font-semibold", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    {kept === undefined ? null : kept ? <CheckIcon aria-hidden="true" className="mt-[0.2em] size-[1em] shrink-0" /> : <XIcon aria-hidden="true" className="mt-[0.2em] size-[1em] shrink-0" />}
    <span className="min-w-0 flex-1">{children}</span>
  </div>
);
const Rate = ({ rows }: { rows: ("1" | "3" | "6" | "10")[] }) => (
  <Col>
    <Title className="!mb-0">How often one rule was kept</Title>
    <div className="w-full text-left"><Bars track label="6em" thick="1.3em" gap="0.45em" rows={rows.map((k) => ({ label: k === "1" ? "1 rule" : `${k} rules`, value: REPLIES[k].held / REPLIES[k].cases, text: `${percent(REPLIES[k].held, REPLIES[k].cases)}%` }))} /></div>
    <Small>rules in the prompt, at the left</Small>
  </Col>
);
export function PromptsMany({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.25em]">
      <Title className="!mb-[0.2em]">Say this is your prompt</Title>
      {["Use at most 60 words.", "Do not ask a question.", "Never promise a date.", "Do not name other shops.", "Use the word “today”."].map((rule, i) => <RuleLine key={rule} ms={i * 200}>{i + 1}. {rule}</RuleLine>)}
      <Small ms={1100}>… and on to rule 60</Small>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.35em]">
      <Message text={THREE_REPLY.message} />
      {THREE_REPLY.rules.map((rule) => <RuleLine key={rule}>{rule}</RuleLine>)}
      <Answer text={THREE_REPLY.reply} />
    </Col>
  );
  if (at === 2) return <Rate rows={["1"]} />;
  if (at === 3) return <Rate rows={["1", "3", "6", "10"]} />;
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">{REPLIES["10"].all} of {REPLIES["10"].of} replies kept all ten</Title>
      <div aria-hidden="true" className="grid w-[17em] max-w-full grid-cols-10 gap-[0.2em]">
        {[...TEN_KEPT].map((v, i) => <i key={i} className={cn("sc-fade grid aspect-square place-items-center rounded-[2px]", v === "1" ? RIGHT_LOOK : LOOK.off)} style={wait(i * 6)}>{v === "1" ? <CheckIcon strokeWidth={4} className="size-[80%]" /> : null}</i>)}
      </div>
      <p className="t-small flex flex-wrap justify-center gap-x-[1em]"><Key look="still">kept all ten</Key><Key look="off">broke a rule</Key></p>
    </Col>
  );
  if (at === 5) return (
    <Col className="!gap-[0.15em]">
      <Small>one reply: “{TEN_REPLY.reply}”</Small>
      {TEN_REPLY.rules.map((rule, i) => <RuleLine key={rule} kept={TEN_REPLY.held[i] === "1"} ms={i * 90}>{rule}</RuleLine>)}
    </Col>
  );
  if (at === 6) return (
    <Col className="!gap-[0.3em]">
      <RuleLine gone>Do not name other shops.</RuleLine>
      <Small>say no test needs it, so it goes</Small>
      <RuleLine>Never promise a date.</RuleLine>
      <RuleLine>Do not use any digits.</RuleLine>
      <Down />
      <Box on ms={400}>code: any digits? check each reply</Box>
    </Col>
  );
  return (
    <Col className="!gap-[0.3em]">
      <Message text="Say a long message: the desk, the move, a missing screw, a date …" />
      <Down />
      <Box on ms={200}>call 1: find the facts</Box>
      <Down ms={300} />
      <Paper className="sc-in w-full text-left"><p className="t-small">desk · a screw is missing · needed by Friday</p></Paper>
      <Down ms={500} />
      <Box on ms={600}>call 2: write the reply</Box>
    </Col>
  );
}

/* ---------- not the same twice ---------- */
export function PromptsAgain({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Message text={TWICE.message} />
      <div className="grid w-full grid-cols-2 gap-[0.8em]">
        {TWICE.answers.map((answer, i) => <Answer key={i} text={answer} label={`run ${i + 1}`} tone={teamIn(answer) === LOOSE_LEG.team ? "ok" : "bad"} className="!items-center !self-start" />)}
      </div>
      <Small>full prompt, temperature 1</Small>
    </Col>
  );
  if (at === 1) return <Col><Totals rows={SAMPLED.map((right, i) => [`run ${i + 1}`, right])} note={`right answers, of ${COUNT}: full prompt, temperature 1`} /></Col>;
  return (
    <Col>
      <Box dashed><BanIcon aria-hidden="true" className="mr-[0.3em] inline size-[1.1em] align-[-0.15em]" />a model that takes no temperature</Box>
      <Down ms={300} />
      <Small ms={500}>our five runs at temperature 1, right answers</Small>
      <div className="grid w-full grid-cols-5 gap-[0.3em]">
        {SAMPLED.map((right, i) => {
          const end = right === SAMPLED_RIGHT.low ? "lowest" : right === SAMPLED_RIGHT.high ? "highest" : null;
          return (
            <div key={i} className="sc-in flex flex-col items-center gap-[0.15em]" style={wait(700 + i * 150)}>
              <b className={cn("w-full rounded border bg-card font-semibold tabular-nums", end && "border-[1.5px] border-foreground bg-accent")}>{right}</b>
              {end ? <span className="t-small">{end}</span> : null}
            </div>
          );
        })}
      </div>
    </Col>
  );
}

/* ---------- where the prompt lives ---------- */
const Versus = () => {
  const rows = [["the screws", SHOWN["rule-10"]], ["the loose leg", SHOWN["rule-16"]], ["the charger", SHOWN["rule-03"]], ["the “7”", SHOWN["order-08"]]] as const;
  const mark = (answer: string, team: string) => <Say tone={teamIn(answer) === team ? "ok" : "bad"} className="t-small">{teamIn(answer) ?? answer}</Say>;
  return (
    <Col>
      <Sheet head={["message", "short", "full"]} rows={rows.map(([name, m]) => [<span key="t" className="t-small">{name}</span>, mark(m.answers.form, m.team), mark(m.answers.full, m.team)])} />
    </Col>
  );
};
export function PromptsHome({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.4em]">
      <Title className="!mb-0">Say your repo</Title>
      {[["app.py", "the code"], ["sort_prompt.txt", "the prompt, version 3"], ["messages.csv", "the test set"]].map(([file, name], i) => (
        <div key={file} className="sc-in flex w-full items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.8em] py-[0.4em] text-left" style={wait(i * 250)}><code className="t-small font-mono font-semibold">{file}</code><span className="t-small">{name}</span></div>
      ))}
    </Col>
  );
  if (at === 1) return <Versus />;
  if (at === 2) return (
    <Col>
      <Box>the same prompt</Box>
      <div className="flex w-full items-start gap-[0.8em]">
        <MiniWall wall={WALLS.full} name={`our model: ${LADDER.full.right}`} />
        <MiniWall name="another model: run it" />
      </div>
    </Col>
  );
  return (
    <Col className="!gap-[0.3em]">
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-accent px-[0.8em] py-[0.4em] text-left">
        <p className="t-small font-semibold">the same in each call: kept in the cache</p>
        {["task", "what each team does", "rules", "examples"].map((part) => <p key={part} className="t-small mt-[0.2em] rounded border bg-card px-[0.5em]">{part}</p>)}
      </div>
      <div className="w-full rounded-lg border border-dashed border-foreground px-[0.8em] py-[0.4em] text-left"><p className="t-small font-semibold">new in each call</p><p className="t-small">the message</p></div>
    </Col>
  );
}
