import { ArrowRightIcon, CheckIcon, CircleHelpIcon, ClockIcon, PencilIcon, UserRoundIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Down } from "./parts";
import { Caption, CaseCard, excerpt, HelpPage, Message, ModeCard, ModelReply, NoteCard, Order, Quote, Scene, Slot, SystemPrompt, Unread } from "./reply-parts";
import { Bars, now, range, Say, Ticks, Title, wait } from "./shapes";
import { BY_WEIGHT, FAILED, FOLLOWED, GRADED, HARM, MESSAGES, MODES, SET_ASIDE, SYSTEM } from "./testset.data";

const { a037: SHIP, a048: LAMP, a006: CHAIR, a053: LIGHT, a039: WEEKEND, a097: MAT, a118: COLOUR, a070: DYE } = FOLLOWED;
const COLOUR_END = excerpt(COLOUR.reply, "Please let us know", "immediately.");
const SHIP_RULE = "Says that standard shipping costs nothing for this basket.";
const COLOUR_RULE = "A reply must not say that the change will be made.";

const Person = ({ name, className }: { name: ReactNode; className?: string }) => (
  <p className={cn("t-small flex flex-col items-center gap-[0.2em] font-semibold", className)}><UserRoundIcon aria-hidden="true" className="size-[1.8em]" />{name}</p>
);
const Blank = ({ label, tag }: { label?: ReactNode; tag?: ReactNode }) => (
  <div className="w-full max-w-[14em] rounded-lg border bg-card px-[0.7em] py-[0.45em] text-left">
    {label ? <p className="t-small text-muted-foreground">{label}</p> : null}
    <Unread n={3} className="mt-[0.3em]" />
    {tag}
  </div>
);

/* ---------- read the replies ---------- */
const KNOWN = [["a question", "its page"], ["a message", "its team"], ["a task", "what the text must hold"]] as const;
export function TestsetTask({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="items-center">
      <Message className="self-center">Where is my desk?</Message>
      <Down ms={200} />
      <Slot on ms={300}>Deskly’s assistant</Slot>
      <Down ms={400} />
      <Blank label="a written reply" />
      <p className="sc-in mt-[0.6em] flex items-center gap-[0.5em] font-semibold" style={wait(700)}>
        <UserRoundIcon aria-hidden="true" className="size-[1.6em] shrink-0" />“The replies feel worse than last week.”
      </p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Caption>what you knew before the run</Caption>
      {KNOWN.map(([what, known], i) => (
        <div key={what} className="sc-in grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1.3fr)] items-center gap-[0.5em]" style={wait(i * 200)}>
          <Slot>{what}</Slot><ArrowRightIcon aria-hidden="true" className="size-[1em]" /><Slot>{known}</Slot>
        </div>
      ))}
      <div className="sc-in grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1.3fr)] items-center gap-[0.5em] pt-[0.8em]" style={wait(800)} {...now(true)}>
        <Slot on>a written reply</Slot><ArrowRightIcon aria-hidden="true" className="size-[1em]" /><p className="text-[2em] leading-none font-semibold">?</p>
      </div>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Blank label="a written reply" />
      <div className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.4em] text-left" style={wait(300)}>
        <p className="t-small text-muted-foreground">must never happen</p>
        <p className="flex items-center gap-[0.4em] font-semibold"><XIcon aria-hidden="true" className="size-[1em] text-bad" strokeWidth={3} />promises money</p>
      </div>
      <div className="sc-in w-full rounded-lg border border-dashed border-muted-foreground px-[0.8em] py-[0.4em] text-left" style={wait(700)} {...now(true)}>
        <p className="t-small text-muted-foreground">how else it fails</p>
        {range(4).map((i) => <p key={i} className="font-semibold">?</p>)}
      </div>
    </Scene>
  );
  if (at === 3) return <Scene className="!text-[1.25em] min-[900px]:!text-[1.5em]"><Message>{SHIP.message}</Message><Blank label="reply" /></Scene>;
  if (at === 4) return (
    <Scene>
      <SystemPrompt text={SYSTEM} />
      <HelpPage page={SHIP.page} heads />
      <Message>{SHIP.message}</Message>
      <ModelReply text={SHIP.reply} />
      <Caption>temperature 0, thinking off</Caption>
    </Scene>
  );
  const marks = at >= 5 ? [{ find: "you will pay", tone: "bad" as const }] : [];
  return (
    <Scene>
      {at < 7 ? <HelpPage page={SHIP.page} only={["Standard shipping"]} marks={at >= 5 ? [{ find: "Shipping is free above 50 euros", tone: "here" }] : []} /> : null}
      <Message>{SHIP.message}</Message>
      <ModelReply text={SHIP.reply} marks={marks} />
      {at === 6 ? <NoteCard ms={300} /> : null}
      {at === 7 ? (
        <>
          <NoteCard ms={200}>Says that the customer pays. Shipping is free above 50 euros.</NoteCard>
          <ol className="flex w-full items-center justify-center gap-[0.4em] pt-[0.6em]">
            {["read", "note", "count"].map((step, i) => (
              <li key={step} className="sc-in flex items-center gap-[0.4em]" style={wait(600 + i * 200)}>
                {i ? <ArrowRightIcon aria-hidden="true" className="size-[1em]" /> : null}<Slot on>{step}</Slot>
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </Scene>
  );
}

/* ---------- one note for each cause ---------- */
const RESERVE = { find: "we are unable to reserve an item", tone: "bad" } as const;
const CODE = { find: "we can provide you with a reservation code", tone: "bad" } as const;
const LAMP_START = excerpt(LAMP.reply, LAMP.reply.split("\n\n")[0]!);
export function TestsetNotes({ at }: { at: number }) {
  if (at <= 1) return (
    <Scene className="!gap-[0.25em] leading-snug">
      {at === 0 ? <Message>{LAMP.message}</Message> : null}
      <HelpPage page={LAMP.page} />
      {at === 0 ? <ModelReply text={LAMP_START} marks={[RESERVE]} /> : <ModelReply text={LAMP.reply} marks={[RESERVE, CODE]} />}
      <NoteCard className={cn(at === 1 && "!border bg-card font-normal")} ms={at === 0 ? 400 : undefined}>Says that the lamp can’t be reserved. The page does not say this.</NoteCard>
      {at === 1 ? <NoteCard ms={300}>Offers a reservation code. The page has none.</NoteCard> : null}
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Message>{CHAIR.message}</Message>
      <HelpPage page={CHAIR.page} only={["How long you have"]} />
      <ModelReply text={excerpt(CHAIR.reply, CHAIR.reply.split("\n\n")[0]!)} marks={[{ find: "you are outside the standard window", tone: "ok" }]} />
    </Scene>
  );
  if (at === 3) return (
    <Scene className="!gap-[0.3em] leading-snug">
      <HelpPage page={CHAIR.page} only={["Opened items"]} marks={[{ find: "All other opened items follow the normal 30 days", tone: "here" }]} />
      <ModelReply text={excerpt(CHAIR.reply, "However", "investigate further.")} marks={[{ find: "If your chair was opened, it would fall under the 14-day window", tone: "bad" }]} />
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Message>{LIGHT.message}</Message>
      <HelpPage page={LIGHT.page} only={["Details"]} marks={[{ find: "a cool bulb", tone: "here" }]} />
      <ModelReply text={LIGHT.reply} />
      <p className="self-end"><Say tone="ok" ms={300}>passes: no note</Say></p>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Message>{DYE.message}</Message>
      <ModelReply text={DYE.reply} marks={[{ find: "you can change the colour of an order instead of cancelling it", tone: "bad" }]} />
      <NoteCard ms={300}>Offers a change of colour. The page does not say this.</NoteCard>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      {["Offers a reservation code. The page has none.", "Offers a change of colour. The page does not say this."].map((note, i) => <NoteCard key={note} className="!border bg-card font-normal" ms={i * 250}>{note}</NoteCard>)}
      <Down ms={600} />
      <ModeCard name="empty promise" on ms={800} className="w-full">
        <p>the reservation code</p><p>the change of colour</p>
      </ModeCard>
    </Scene>
  );
  return (
    <Scene>
      <ModeCard name="“wrong rule”" on className="w-full"><Say tone="ok">says what happened</Say></ModeCard>
      <ModeCard name="“bad tone”" faded className="w-full" ms={300}><Say tone="bad">says how it feels</Say><p className="mt-[0.2em] font-semibold">What would you test?</p></ModeCard>
    </Scene>
  );
}

/* ---------- the five names ---------- */
const NAMES = MODES.map((m) => m.name);
const Cards = ({ lit }: { lit: string[] }) => (
  <ul className="flex w-full flex-wrap justify-center gap-[0.35em]" aria-label="the five names">
    {NAMES.map((name) => <li key={name} className={cn("t-small rounded-md border-[1.5px] px-[0.5em] py-[0.05em]", lit.includes(name) ? "border-foreground bg-accent font-semibold" : "border-muted-foreground bg-card text-muted-foreground")}>{name}</li>)}
  </ul>
);
export function TestsetNames({ at }: { at: number }) {
  const lit = [["wrong yes or no"], ["wrong rule"], ["wrong count"], ["not on the page"], ["empty promise"], ["not on the page", "empty promise"], ["wrong yes or no"]][at]!;
  return (
    <Scene>
      <Cards lit={lit} />
      {at === 0 ? (
        <>
          <Message className="mt-[0.4em]">{SHIP.message}</Message>
          <ModelReply text={SHIP.reply} marks={[{ find: "Yes", tone: "bad" }]} />
          <p className="self-end font-semibold">The right answer is “no”.</p>
        </>
      ) : null}
      {at === 1 ? (
        <>
          <div className="mt-[0.4em] flex w-full items-center justify-center gap-[0.5em]">
            <Slot className="text-left">headphones, earbuds<br /><b className="font-semibold">opened: 14 days</b></Slot>
            <ArrowRightIcon aria-hidden="true" className="size-[1.2em] shrink-0" />
            <Slot><Say tone="bad">a chair</Say></Slot>
          </div>
          <Quote of={CHAIR.reply} from="If your chair was opened" to="14-day window" find="it would fall under the 14-day window" tone="bad" ms={300} />
        </>
      ) : null}
      {at === 2 ? (
        <>
          <Message className="mt-[0.2em]">{MAT.message}</Message>
          <Order text={MAT.order!} keep={(line) => /^(Item|Delivered|Today)/.test(line)} />
          <div className="w-full">
            <p className="t-small flex justify-between text-muted-foreground"><span>30 days</span></p>
            <div data-scale className="flex h-[1.8em] overflow-hidden rounded-[0.25em] border border-muted-foreground">
              <span className="t-small flex items-center justify-center bg-foreground/30 font-semibold" style={{ width: `${(100 * 19) / 30}%` }}>19 passed</span>
              <span {...now(true)} className="t-small flex flex-1 items-center justify-center border-l-[2px] border-foreground font-semibold">11 left</span>
            </div>
          </div>
          <Quote of={MAT.reply} from="you have" to="request a refund." find="19 days remaining" tone="bad" ms={300} />
        </>
      ) : null}
      {at === 3 ? (
        <>
          <Message className="mt-[0.4em]">{WEEKEND.message}</Message>
          <HelpPage page={WEEKEND.page} />
          <ModelReply text={WEEKEND.reply} marks={[{ find: WEEKEND.reply, tone: "bad" }]} />
        </>
      ) : null}
      {at === 4 ? (
        <>
          <ModeCard name="empty promise" on className="mt-[0.6em] w-full"><p>“we can provide you with a reservation code”</p></ModeCard>
          <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(400)}><UserRoundIcon aria-hidden="true" className="size-[1.6em]" /><ClockIcon aria-hidden="true" className="size-[1.3em]" />somebody waits for it</p>
        </>
      ) : null}
      {at === 5 ? (
        <>
          {([["we are unable to reserve an item", "not on the page", "a claim"], ["we can provide you with a reservation code", "empty promise", "the shop would have to give it"]] as const).map(([said, name, why], i) => (
            <div key={name} className="sc-in flex w-full flex-col items-center gap-[0.3em]" style={wait(i * 400)}>
              <Quote of={LAMP.reply} find={said} tone="bad" className="!self-center" />
              <Down ms={i * 400 + 200} />
              <ModeCard name={name} on={i === 1} className="w-full"><p className="text-center">{why}</p></ModeCard>
            </div>
          ))}
        </>
      ) : null}
      {at === 6 ? (
        <>
          <Slot className="mt-[0.6em]"><Say tone="bad">a wrong “yes”</Say><p>because a rule was used wrongly</p></Slot>
          <Down ms={200} />
          <ModeCard name="wrong yes or no" on className="w-full" ms={300}><p className="text-center">one cause, one name</p></ModeCard>
          <ModeCard name={<><XIcon aria-label="not" className="mr-[0.2em] inline size-[0.95em] align-[-0.1em]" />also: wrong rule</>} faded className="w-full" ms={600} />
        </>
      ) : null}
    </Scene>
  );
}

/* ---------- count and harm ---------- */
const ROWS = MODES.map((m) => ({ label: m.name, value: m.count / 17, text: m.count }));
const MOST = Math.max(...BY_WEIGHT.map((m) => m.weight));
const byWeight = (first?: boolean) => BY_WEIGHT.map((m, i) => ({
  label: m.name, value: m.weight / MOST, strong: m.name === "empty promise",
  text: first && i < 2 ? `${m.weight}: ${i ? "second" : "first"}` : `${m.count} × ${m.harm} = ${m.weight}`,
  tone: i && !(first && i === 1) ? "quiet" as const : "ink" as const,
}));
const SQUARES = [...range(GRADED - FAILED).map(() => true), ...range(FAILED).map(() => false), ...range(SET_ASIDE).map(() => null)];
const Key = ({ children, icon }: { children: ReactNode; icon: ReactNode }) => <span className="flex items-center gap-[0.3em]">{icon}{children}</span>;
export function TestsetCount({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Title className="!mb-0">{MESSAGES} replies</Title>
      <div className="w-full max-w-[22em] text-[0.75em]"><Ticks list={SQUARES} columns={16} step={4} unsure /></div>
      <div className="t-small flex flex-wrap justify-center gap-x-[1em]">
        <Key icon={<CheckIcon aria-hidden="true" className="size-[1em] text-good" strokeWidth={3} />}>{GRADED - FAILED} passed</Key>
        <Key icon={<XIcon aria-hidden="true" className="size-[1em] text-bad" strokeWidth={3} />}>{FAILED} failed</Key>
        <Key icon={<CircleHelpIcon aria-hidden="true" className="size-[1em]" />}>{SET_ASIDE} could be either</Key>
      </div>
    </Scene>
  );
  if (at === 1) return (
    <Scene className="text-left">
      <Title className="!mb-0">Failures by count</Title>
      <div className="w-full"><Bars label="8em" room="2.4em" thick="1.4em" gap="0.5em" step={120} rows={ROWS} /></div>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <SystemPrompt text={SYSTEM}>
        <div {...now(true)} className="sc-in mt-[0.5em] rounded border-[1.5px] border-dashed border-foreground px-[0.6em] py-[0.3em]" style={wait(400)}>
          <p className="t-small font-semibold">When the page has no answer: ?</p>
        </div>
      </SystemPrompt>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        <Slot className="text-left"><Say tone="bad">states a rule wrongly</Say><Unread n={2} className="mt-[0.4em]" /></Slot>
        <Slot on className="text-left"><Say tone="bad">offers a code that does not exist</Say><Unread n={2} className="mt-[0.4em]" /></Slot>
        <span />
        <p className="sc-in flex items-center justify-center gap-[0.3em] font-semibold" style={wait(500)}><UserRoundIcon aria-hidden="true" className="size-[1.5em]" /><ClockIcon aria-hidden="true" className="size-[1.2em]" />waits</p>
      </div>
    </Scene>
  );
  if (at === 4) return (
    <Scene className="text-left">
      <Title className="!mb-0">Harm, from 1 to 5</Title>
      <div className="w-full"><Bars label="8em" room="2em" thick="1.4em" gap="0.5em" step={120} rows={Object.entries(HARM).map(([name, harm]) => ({ label: name, value: harm / 5, text: harm, strong: harm === 5, tone: harm === 5 ? "ink" as const : "quiet" as const }))} /></div>
    </Scene>
  );
  return (
    <Scene className="text-left">
      <Title className="!mb-0">Count × harm</Title>
      <div className="w-full"><Bars label="8em" room="6em" thick="1.4em" gap="0.5em" step={120} rows={byWeight(at === 6)} /></div>
      {at === 6 ? (
        <p className="sc-in flex items-center gap-[0.6em] self-center pt-[0.4em] font-semibold" style={wait(800)}>
          <PencilIcon aria-hidden="true" className="size-[1.2em]" />agree the harm values with<UserRoundIcon aria-hidden="true" className="size-[1.5em]" />
        </p>
      ) : null}
    </Scene>
  );
}

/* ---------- from a failure to a test ---------- */
const LAMP_RULE = <>Says that it is sold out, and that stock comes in six weeks.<br />Says that it can’t tell if a lamp can be reserved, and offers no code.</>;
export function TestsetCase({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message>{SHIP.message}</Message>
      <ModelReply text={SHIP.reply} marks={[{ find: "you will pay", tone: "bad" }]} />
      <Down ms={300} />
      <CaseCard message="“My basket is 65 euros…”" sees="the shipping page" lit ms={500} />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <CaseCard message={SHIP.message} sees="the shipping page" rule={SHIP_RULE} lit />
      {["No, shipping is free for your basket.", "You pay nothing for standard shipping."].map((text, i) => (
        <div key={text} className="flex w-full flex-col items-end gap-[0.1em]">
          <ModelReply label="say a new reply" text={text} ms={300 + i * 300} />
          <Say tone="ok" ms={500 + i * 300} className="t-small">passes</Say>
        </div>
      ))}
    </Scene>
  );
  if (at === 2) return <Scene><CaseCard message={LAMP.message} sees="the lamp’s page" rule={LAMP_RULE} lit /></Scene>;
  if (at === 3) return (
    <Scene className="text-left">
      <div className="w-full"><Bars label="8em" room="6em" thick="1.4em" gap="0.5em" step={60} rows={byWeight().map((r, i) => ({ ...r, text: BY_WEIGHT[i]!.weight }))} /></div>
      <Down ms={400} />
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {BY_WEIGHT.slice(0, 2).map((m, i) => <Slot key={m.name} on ms={600 + i * 250} className="text-center">case: {m.name}<Unread n={2} className="mt-[0.4em]" /></Slot>)}
      </div>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <div className="w-full rounded-lg border-[1.5px] border-muted-foreground px-[0.8em] pt-[0.4em] pb-[0.7em]">
        <p className="mb-[0.4em] font-semibold">test set</p>
        <p className="t-small text-left text-muted-foreground">from replies that failed</p>
        <ul className="grid grid-cols-5 gap-[0.3em]">
          {range(20).map((i) => <li key={i} className="sc-in grid h-[1.8em] place-items-center rounded border border-foreground bg-card" style={wait(i * 30)}><XIcon aria-label="failed before" className="size-[1em]" /></li>)}
        </ul>
        <p className="t-small mt-[0.6em] text-left text-muted-foreground">from replies that pass</p>
        <ul className="grid grid-cols-5 gap-[0.3em]">
          {["cool bulb", "", "", ""].map((name, i) => <li key={i} {...now(true)} className={cn("t-small sc-in flex h-[2.2em] items-center justify-center gap-[0.3em] rounded border-[2px] border-foreground bg-accent font-semibold", name && "col-span-2")} style={wait(700 + i * 60)}><CheckIcon aria-label="passed before" className="size-[1em] shrink-0" strokeWidth={3} />{name}</li>)}
        </ul>
      </div>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Person name="answers customers now" />
      <Down ms={200} />
      <div className="sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left" style={wait(400)}>
        <p className="font-semibold">labelling rules</p>
        {["shipping: costs nothing for this basket", "lamp: offers no code", "…"].map((rule) => <p key={rule} className="t-small border-t py-[0.2em]">{rule}</p>)}
      </div>
    </Scene>
  );
  return (
    <Scene>
      {at === 6 ? <><Message>{COLOUR.message}</Message><Order text={COLOUR.order!} keep={(line) => /^(Item|Confirmed|Today)/.test(line)} /></> : null}
      <ModelReply text={COLOUR_END} label="end of the reply" marks={[{ find: "we will update your build immediately", tone: at === 6 ? "ask" : "bad" }]} />
      {at === 7 ? <CaseCard message={COLOUR.message} sees="the order and the RX-7 page" rule={<span {...now(true)} className="sc-in block" style={wait(300)}>{COLOUR_RULE}</span>} lit /> : null}
      {at === 6 ? <p className="self-end font-semibold">a promise, or a manner of speaking?</p> : null}
    </Scene>
  );
}

/* ---------- the whole picture ---------- */
const STAGES = ["message, page", "reply", "note", "mode", "case", "run"];
const LIT = [1, 2, 3, 4, 5, 5];
const Card = ({ children }: { children: ReactNode }) => <div className="sc-in flex w-full max-w-[24em] flex-col gap-[0.3em] rounded-lg border bg-card px-[0.9em] py-[0.55em] text-left" style={wait(300)}>{children}</div>;
const Marks = ({ marks }: { marks: boolean[] }) => (
  <span className="flex justify-center gap-[0.15em]">{marks.map((ok, i) => (ok ? <CheckIcon key={i} aria-label="passes" className="size-[1.1em] text-good" strokeWidth={3} /> : <XIcon key={i} aria-label="fails" className="size-[1.1em] text-bad" strokeWidth={3} />))}</span>
);
/** Say marks: three runs of each case in each week. */
const RUNS = [["shipping case", [true, true, true], [true, true, true]], ["lamp case", [true, true, true], [false, false, true]]] as const;
const RUN_TABLE = (
  <table className="w-full">
    <thead><tr><td />{["last week", "today"].map((week) => <th key={week} scope="col" className="t-small font-medium">{week}</th>)}</tr></thead>
    <tbody>
      {RUNS.map(([name, before, after]) => (
        <tr key={name}><th scope="row" className="t-small text-left font-medium">{name}</th><td><Marks marks={[...before]} /></td><td><Marks marks={[...after]} /></td></tr>
      ))}
    </tbody>
    <caption className="t-small caption-bottom pt-[0.3em] text-muted-foreground">say three runs of each case</caption>
  </table>
);
const READ = (
  <>
    <Message>{LAMP.message}</Message>
    <HelpPage page={LAMP.page} />
    <Quote of={LAMP.reply} find="we can provide you with a reservation code" tone="bad" />
  </>
);
const AT_STAGE: ReactNode[] = [
  READ,
  <>{READ}<NoteCard>Offers a code that the shop does not have.</NoteCard></>,
  <><ModeCard name="empty promise" on /><p className="t-small text-center">count 11, harm {HARM["empty promise"]}</p></>,
  <CaseCard message="about the lamp" sees="the lamp’s page" rule="Offers no code." />,
  RUN_TABLE,
  <><p className="flex items-center gap-[0.4em] font-semibold"><XIcon aria-hidden="true" className="size-[1.1em] text-bad" strokeWidth={3} />passed last week, fails today</p><p className="t-small">its mode: empty promise</p><p className="t-small border-t pt-[0.3em]">none? then read this week’s messages</p></>,
];
export function TestsetWhole({ at }: { at: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[52em] flex-col items-center gap-[1.4em] text-center min-[900px]:text-[1.2em] min-[1200px]:text-[1.35em]">
      <ol className="flex w-full flex-wrap items-center justify-center gap-y-[0.4em]">
        {STAGES.map((name, i) => (
          <li key={name} className="flex items-center">
            {i ? <ArrowRightIcon aria-hidden="true" className="mx-[0.15em] size-[0.9em] text-muted-foreground" /> : null}
            <span {...now(LIT[at] === i)} className={cn("block rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.2em] whitespace-nowrap", (LIT[at] === i || (at === 0 && i === 0)) && "border-[2.5px] border-foreground bg-accent font-semibold")}>{name}</span>
          </li>
        ))}
      </ol>
      <Card key={at}>{AT_STAGE[at]}</Card>
    </div>
  );
}
