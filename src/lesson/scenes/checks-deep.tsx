import { CpuIcon, LockIcon, PencilIcon, SearchIcon, UserRoundIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Cross, cells, Grid, Key, Keys, Lucky, NOT_STOPPED, Sample, Tick } from "./checks-parts";
import { ANY, BY_PLANTED, CALLS, CHECKS, CLOSE, FOLLOWED, FOUND, HAND, HANDS, HIDDEN, HOURS, IN_EUROS, INPUT, LENGTHS, MOST_WORDS, N, PERSON_EUROS, PRICE, PROMISE_WORDS, REPAIR, SAY, SKIP_WORDS, UNREAD } from "./checks.data";
import { Down } from "./parts";
import { BlankCard, CantReadIcon, Caption, excerpt, HelpPage, Message, ModeCard, ModelReply, Scene, Slot, SystemPrompt, Unread } from "./reply-parts";
import { Bars, now, range, Say, Title, wait } from "./shapes";

const { a005: GIFT, a101: LAST, a069: CANCEL, a011: SWAP, a114: WARRANTY } = FOLLOWED;
const f2 = (x: number) => x.toFixed(2);
const curly = (text: string) => text.replace(/'/g, "’");
const n = (x: number) => x.toLocaleString("en-US");
const WORDS = PROMISE_WORDS.map(curly).map((w) => w.replace(/\bi\b/g, "I"));

const wordsOf = (text: string) => new Set(text.toLowerCase().match(/[a-z0-9]+/g));
/** The words of `text` that `other` also holds, as they stand in `text`. */
const sharedWith = (text: string, other: string) => [...new Set(text.match(/[A-Za-z0-9]+/g))].filter((w) => wordsOf(other).has(w.toLowerCase()));
const marked = (text: string, other: string) => sharedWith(text, other).map((find) => ({ find, tone: "here" as const }));
const keeps = (text: string, of: string) => [...wordsOf(of)].filter((w) => wordsOf(text).has(w)).length;

/* ---------- why not count shared words ---------- */
const PROGRAM = "The cat sits on the mat.", HUMAN = "The cat is sitting on the mat.";
const SUMMARY = "A customer can return an opened desk mat within 30 days of delivery.";
const SHORT = "Opened mats can be returned within 30 days.";
const YEAR = (year: number) => `… will expire on 14 August ${year}. …`;
export function ChecksWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        <div className="flex flex-col items-center gap-[0.4em]"><p className="t-small text-muted-foreground">a label field</p><Slot>refund</Slot><p className="flex items-center gap-[0.3em] font-semibold"><Tick />equal</p></div>
        <div className="flex flex-col items-center gap-[0.4em]" {...now(true)}><p className="t-small text-muted-foreground">a written reply</p><Slot className="w-full"><Unread n={4} /></Slot><p className="flex items-center gap-[0.3em] font-semibold"><Cross />equal?</p></div>
      </div>
      <div className="sc-in mt-[0.4em] flex w-full items-center gap-[0.5em] border-t pt-[0.6em]" style={wait(500)}>
        <UserRoundIcon aria-hidden="true" className="size-[2em] shrink-0" /><PencilIcon aria-hidden="true" className="size-[1.2em] shrink-0" />
        <BlankCard label="translation 1" /><BlankCard label="translation 2" />
      </div>
      <p className="sc-in font-semibold" style={wait(800)}>a person marks: slow, costly</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <ModelReply label="say a translation by a program" text={PROGRAM} marks={marked(PROGRAM, HUMAN)} className="!self-center" />
      <ModelReply label="say a translation by a person" text={HUMAN} marks={marked(HUMAN, PROGRAM)} className="!self-center" ms={300} />
      <Caption ms={600}>marked: the words that both use</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <ModelReply label="say a summary by a person" text={SUMMARY} marks={marked(SUMMARY, SHORT)} className="!self-center" />
      <ModelReply label="say a summary by a program" text={SHORT} className="!self-center" ms={300} />
      <Caption ms={600}>marked: the words that the program also has</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <ModelReply label="reference answer" text={YEAR(2028)} className="!self-center" />
      <ModelReply label="copy" text={YEAR(2029)} marks={[{ find: "2029", tone: "bad" }]} className="!self-center" ms={200} />
      <p className="t-small self-start text-muted-foreground">shared-word score of the whole reply against the reference</p>
      <div className="w-full text-left"><Bars track label="6em" rows={[{ label: "reference", value: 1, text: f2(1), tone: "quiet" }, { label: "copy", value: CLOSE.scores.words[1]!, text: f2(CLOSE.scores.words[1]!), strong: true }]} /></div>
    </Scene>
  );
  return (
    <Scene>
      <SystemPrompt text="say the prompt, after a change" />
      <Down ms={200} />
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.35em] text-left" {...now(true)}>
        <p className="t-small text-muted-foreground">say checks that run after every change</p>
        {([["contains: 14 days", true], ["holds no “we will”", true], ["at most 60 words", false]] as const).map(([check, ok], i) => (
          <p key={check} className="sc-in flex items-center gap-[0.5em] border-t py-[0.2em] font-semibold" style={wait(400 + i * 200)}>{ok ? <Tick /> : <Cross />}{check}</p>
        ))}
      </div>
      <p className="sc-in font-semibold" style={wait(1100)}>one fails, so the change does not ship</p>
    </Scene>
  );
}

/* ---------- shared words by hand ---------- */
const Formula = ({ of, ms }: { of: { same: number; all: number; score: number }; ms?: number }) => (
  <p {...now(true)} className="sc-in text-[1.4em] font-semibold tabular-nums" style={wait(ms ?? 0)}>{of.same} ÷ {of.all} = {f2(of.score)}</p>
);
/** Each different word of both texts once, with a number, so that they can be counted. */
const AllWords = ({ reply }: { reply: string }) => {
  const [a, b] = [wordsOf(HAND.reference), wordsOf(reply)];
  return (
    <ol aria-label="all different words" className="flex w-full flex-wrap justify-center gap-[0.25em]">
      {[...new Set([...a, ...b])].map((word, i) => (
        <li key={word} className={cn("t-small flex items-baseline gap-[0.25em] rounded border bg-card px-[0.35em]", a.has(word) && b.has(word) && "border-[1.5px] border-foreground bg-accent font-semibold underline")}>
          <span className="text-muted-foreground tabular-nums">{i + 1}</span>{word}
        </li>
      ))}
    </ol>
  );
};
export function ChecksShared({ at }: { at: number }) {
  if (at === 3) return (
    <Scene>
      <Title className="!mb-0">Shared-word score</Title>
      <div className="w-full text-left"><Bars track label="7em" rows={[{ label: "right reply", value: HANDS.right.score, text: f2(HANDS.right.score), tone: "quiet" }, { label: "wrong reply", value: HANDS.wrong.score, text: f2(HANDS.wrong.score), strong: true }]} /></div>
      <p className="sc-in rounded-md border-[1.5px] border-foreground bg-accent px-[0.8em] py-[0.3em] font-semibold" style={wait(700)}>shared words ÷ all different words of both texts</p>
    </Scene>
  );
  const reply = at === 2 ? HAND.wrong : HAND.right;
  return (
    <Scene>
      <ModelReply label="reference answer" text={HAND.reference} marks={at ? marked(HAND.reference, reply) : []} className="!self-center" />
      <ModelReply label={at === 2 ? "say a wrong reply" : "say a right reply"} text={reply} marks={at ? [...marked(reply, HAND.reference), ...(at === 2 ? [{ find: "40", tone: "bad" as const }] : [])] : []} className="!self-center" />
      {at ? <AllWords reply={reply} /> : null}
      {at ? <Caption>marked: the words that both have</Caption> : null}
      {at === 1 ? <Formula of={HANDS.right} ms={500} /> : null}
      {at === 2 ? <Formula of={HANDS.wrong} ms={500} /> : null}
    </Scene>
  );
}

/* ---------- no threshold fits ---------- */
const REF = excerpt(WARRANTY.reply, "Since your order", "14 August 2028**.").replace(/^… | …$|\*\*/g, "");
const COPY = excerpt(CLOSE.wrong, "Since your order", "14 August 2029**.").replace(/^… | …$|\*\*/g, "");
const REF_WORDS = wordsOf(REF).size;
/** Say scores of seven right and seven wrong replies. */
const SPREAD = [[true, [0.33, 0.47, 0.58, 0.69, 0.75, 0.84, 0.93]], [false, [0.4, 0.52, 0.64, 0.72, 0.8, 0.88, 0.97]]] as const;
const CUT = 0.62;
const Count = ({ x, wrong, above }: { x: number; wrong?: boolean; above?: boolean }) => (
  <td className={cn("px-[0.6em] py-[0.35em] text-[1.3em] font-semibold", wrong && "bg-bad-soft", above && "border-l-[3px] border-foreground")}>
    {x}{wrong ? <span className="t-small block">decided wrongly</span> : null}
  </td>
);
export function ChecksLimit({ at }: { at: number }) {
  const { words, embeddings } = CLOSE.copies;
  if (at === 0) return (
    <Scene>
      <Title className="!mb-0">Copy as high as the right reply, or higher</Title>
      <div className="w-full text-left">
        <Bars track label="7em" room="4em" rows={[{ label: "shared words", value: words.wrong / words.n, text: `${words.wrong} of ${words.n}` }, { label: "embeddings", value: embeddings.wrong / embeddings.n, text: `${embeddings.wrong} of ${embeddings.n}`, tone: "quiet" }]} />
      </div>
    </Scene>
  );
  if (at === 1) return (
    <Scene className="!gap-[0.35em] leading-snug">
      <ModelReply label="one sentence of the reference" text={REF} className="!self-center" />
      <ModelReply label="the copy" text={COPY} marks={[{ find: "2029", tone: "bad" }]} className="!self-center" ms={200} />
      <ModelReply label="a right reply" text={CLOSE.other} className="!self-center" ms={400} />
      <p className="t-small self-start text-muted-foreground">different words of the reference sentence that each keeps</p>
      <div className="w-full text-left">
        <Bars track label="6em" room="4.4em" thick="1.2em" gap="0.4em" rows={[["the copy", keeps(COPY, REF)], ["right reply", keeps(CLOSE.other, REF)]].map(([label, k]) => ({ label: label as string, value: (k as number) / REF_WORDS, text: `${k} of ${REF_WORDS}` }))} />
      </div>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Caption>say scores of replies, on one line from 0 to 1</Caption>
      <div className="w-full px-[0.6em]">
        <p className="t-small text-center font-semibold" style={{ marginLeft: `${200 * CUT - 100}%` }}>one threshold</p>
        <p className="t-small flex"><span className="pr-[0.6em] text-right" style={{ width: `${100 * CUT}%` }}>fails ←</span><span className="pl-[0.6em]">→ passes</span></p>
        <div className="relative h-[5em] border-b-[2px] border-muted-foreground" {...now(true)}>
          {SPREAD.map(([ok, list], row) => list.map((x, i) => (
            <span key={x} className={cn("sc-in absolute -translate-x-1/2", row ? "top-[2.8em]" : "top-[1em]")} style={{ left: `${100 * x}%`, ...wait(i * 90 + row * 45) }}>{ok ? <Tick label="right" /> : <Cross label="wrong" />}</span>
          )))}
          <i aria-hidden="true" className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-foreground" style={{ left: `${100 * CUT}%` }} />
        </div>
        <p className="t-small flex justify-between"><span>0</span><span>1</span></p>
      </div>
      <Keys><Key sign={<Tick label="right" />}>a right reply</Key><Key sign={<Cross label="wrong" />}>a wrong reply</Key></Keys>
    </Scene>
  );
  const { n: all, goodFail, wrongPass } = CLOSE.limit.words;
  return (
    <Scene>
      <Title className="!mb-0">{all} good and {all} wrong replies</Title>
      <table className="w-full border-collapse text-center">
        <thead>
          <tr className="t-small">
            <td />
            <th scope="col" className="px-[0.4em] pb-[0.3em] font-semibold">below the threshold: fails</th>
            <th scope="col" className="border-l-[3px] border-foreground px-[0.4em] pb-[0.3em] font-semibold">above it: passes</th>
          </tr>
        </thead>
        <tbody {...now(true)}>
          <tr className="sc-fade border-t" style={wait(200)}><th scope="row" className="t-small text-left font-medium">good replies</th><Count x={goodFail} wrong /><Count x={all - goodFail} above /></tr>
          <tr className="sc-fade border-t" style={wait(500)}><th scope="row" className="t-small text-left font-medium">wrong replies</th><Count x={all - wrongPass} /><Count x={wrongPass} wrong above /></tr>
        </tbody>
      </table>
    </Scene>
  );
}

/* ---------- what a grade costs ---------- */
const Line = ({ children, ms, strong }: { children: ReactNode; ms?: number; strong?: boolean }) => (
  <p {...now(!!strong)} className={cn("sc-in w-full rounded-md border bg-card px-[0.7em] py-[0.35em] text-center tabular-nums", strong && "border-[1.5px] border-foreground bg-accent font-semibold")} style={wait(ms ?? 0)}>{children}</p>
);
export function ChecksPrice({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Line>{n(SAY.replies)} replies</Line>
      <p className="sc-in mb-[0.8em] font-semibold" style={wait(200)}>say {SAY.questions} of the questions go to a model</p>
      <Line ms={600} strong>code checks: about 0 euros</Line>
      <Caption ms={800}>once somebody has written them</Caption>
    </Scene>
  );
  if (at === 1) return (
    <Scene className="!gap-[0.35em]">
      <div className="flex flex-wrap justify-center gap-[0.3em]">
        {["page", "order", "message", "reply", "question"].map((x, i) => <Slot key={x} ms={i * 90}>{x}</Slot>)}
      </div>
      <p className="font-semibold">in: {PRICE.inputTokens} tokens</p>
      <Down ms={500} />
      <Slot ms={600} className="flex items-center gap-[0.4em]"><CpuIcon aria-hidden="true" className="size-[1.4em]" />one call, one question</Slot>
      <Down ms={700} />
      <p className="font-semibold">out: say {SAY.outTokens} tokens</p>
      <div className="flex gap-[0.3em]"><Slot ms={900}>a reason</Slot><Slot ms={1000}>“pass” or “fail”</Slot></div>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Line>{n(SAY.replies)} × {SAY.questions} = {n(CALLS)} calls</Line>
      <Down ms={200} />
      <Line ms={300}>{n(CALLS)} × {PRICE.inputTokens} = {n(INPUT)} input tokens</Line>
      <Down ms={500} />
      <Line ms={600} strong>say {SAY.inPrice} euro for a million: {f2(IN_EUROS)} euros</Line>
    </Scene>
  );
  return (
    <Scene>
      <p className="flex items-center gap-[0.4em] font-semibold"><UserRoundIcon aria-hidden="true" className="size-[2em]" />a person, say {SAY.minutes} minute a reply</p>
      <Line ms={200}>{n(SAY.replies)} minutes = {HOURS.toFixed(1)} hours</Line>
      <Down ms={400} />
      <Line ms={500} strong>{n(SAY.replies * SAY.minutes)} ÷ 60 × {SAY.hour} = {n(PERSON_EUROS)} euros</Line>
      <Caption ms={700}>about two working days</Caption>
    </Scene>
  );
}

/* ---------- planted faults ---------- */
export function ChecksPlanted({ at }: { at: number }) {
  const lucky = ANY.planted - FOUND.planted;
  if (at === 0) return (
    <Scene>
      <Title className="!mb-0">{N.planted} planted faults</Title>
      <div className="flex flex-wrap justify-center gap-[0.3em]">
        {BY_PLANTED.map((kind) => <Slot key={kind.name} on={kind.found > 0} className="flex items-center gap-[0.3em]">{kind.found ? <SearchIcon aria-label="a check looks for it" className="size-[1em]" /> : null}{kind.name}</Slot>)}
      </div>
      <Grid list={cells(["found", FOUND.planted], ["lucky", lucky], ["none", N.planted - ANY.planted])} columns={9} className="max-w-[18em] text-[0.75em]" />
      <Keys>
        <Key sign={<Sample framed bad><Cross /></Sample>}>stopped at the fault: {FOUND.planted}</Key>
        <Key sign={<Sample bad><Lucky /></Sample>}>lucky fail: {lucky}</Key>
        {NOT_STOPPED}
      </Keys>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Title className="!mb-0">Share that code finds</Title>
      <div className="w-full text-left"><Bars track label="6.5em" room="4.4em" rows={[{ label: "real replies", value: FOUND.real / N.real, text: `${FOUND.real} of ${N.real}` }, { label: "planted faults", value: FOUND.planted / N.planted, text: `${FOUND.planted} of ${N.planted}`, tone: "quiet" }]} /></div>
    </Scene>
  );
  const top = 70;
  const long = CHECKS.length, longLucky = long.failed.real - long.found.real;
  return (
    <Scene className="text-left">
      <Title className="!mb-0">Middle length of a reply, in words</Title>
      <div className="w-full">
        <p className="t-small font-semibold" style={{ marginLeft: `calc(${(100 * MOST_WORDS) / top}% - 7.5em)` }}>limit: {MOST_WORDS} words</p>
        <div data-scale className="relative flex flex-col gap-[0.3em]">
          {([["good replies", LENGTHS.good], ["bad replies", LENGTHS.real]] as const).map(([name, words], i) => (
            <div key={name}>
              <p className="t-small">{name}: {words}</p>
              <span aria-hidden="true" className={cn("sc-bar block h-[1.6em] rounded-[2px]", i ? "bg-foreground" : "bg-foreground/35")} style={{ width: `${(100 * words) / top}%`, ...wait(i * 250) }} />
            </div>
          ))}
          <i data-mark={MOST_WORDS} aria-hidden="true" className="absolute -inset-y-[0.2em] w-[2px] -translate-x-1/2 bg-foreground" style={{ left: `${(100 * MOST_WORDS) / top}%` }} />
        </div>
        <p className="t-small flex justify-between text-muted-foreground"><span>0</span><span>{top}</span></p>
      </div>
      <p className="t-small font-semibold">length check fails {long.failed.real} of {N.real}: {longLucky} lucky fails, {long.found.real} at the fault</p>
      <Grid list={cells(["found", long.found.real], ["lucky", longLucky], ["none", N.real - long.failed.real])} columns={17} step={15} className="max-w-[24em] text-[0.65em]" />
      <Keys><Key sign={<Sample bad><Lucky /></Sample>}>lucky fail</Key>{NOT_STOPPED}</Keys>
    </Scene>
  );
}

/* ---------- a check that looks careful ---------- */
export function ChecksPromise({ at }: { at: number }) {
  const { failed, found } = CHECKS.promise;
  if (at === 0) return (
    <Scene>
      <Caption>the words of the promise check</Caption>
      <div className="flex flex-wrap justify-center gap-[0.35em]">
        {WORDS.map((word, i) => <Slot key={word} ms={i * 70}>{word}</Slot>)}
      </div>
      <ModelReply label="say a reply" text="We will send you a voucher." marks={[{ find: "We will", tone: "bad" }, { find: "voucher", tone: "bad" }]} className="!self-center" ms={700} />
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(900)}><Cross />the reply fails</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Title className="!mb-0">Bad replies that it fails</Title>
      <div className="w-full text-left"><Bars track label="6.5em" room="4.4em" rows={[{ label: "real replies", value: failed.real / N.real, text: `${failed.real} of ${N.real}` }, { label: "planted faults", value: failed.planted / N.planted, text: `${failed.planted} of ${N.planted}`, tone: "quiet" }]} /></div>
    </Scene>
  );
  return (
    <Scene className="!gap-[0.35em]">
      <p className="t-small font-semibold">{failed.real} real bad replies that fail</p>
      <Grid list={cells(["found", found.real], ["lucky", failed.real - found.real])} columns={12} className="max-w-[20em] text-[0.85em]" />
      <Keys>
        <Key sign={<Sample framed bad><Cross /></Sample>}>at the fault: {found.real}</Key>
        <Key sign={<Sample bad><Lucky /></Sample>}>lucky fail: {failed.real - found.real}</Key>
      </Keys>
      <p className="t-small pt-[0.4em] font-semibold" {...now(true)}>{N.good} good replies: how many fail?</p>
      <Grid list={cells(["ask", N.good])} columns={13} className="max-w-[20em] text-[0.85em]" />
    </Scene>
  );
}

/* ---------- why good replies fail ---------- */
const Verdicts = ({ ms = 500 }: { ms?: number }) => (
  <div className="sc-in flex w-full flex-wrap justify-center gap-x-[1.4em] font-semibold" style={wait(ms)}>
    <p className="flex items-center gap-[0.3em]"><Tick label="right" />the reply is good</p>
    <p className="flex items-center gap-[0.3em]"><Cross />the check fails it</p>
  </div>
);
export function ChecksAlarms({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="!gap-[0.35em] leading-snug">
      <Message>{GIFT.message}</Message>
      <ModelReply text={GIFT.reply} marks={[{ find: "feel free", tone: "here" }]} />
      <Verdicts />
    </Scene>
  );
  if (at === 1) return (
    <Scene className="!gap-[0.3em] leading-snug">
      <Message>{LAST.message}</Message>
      <HelpPage page={LAST.page} only={["How long you have"]} marks={[{ find: "money back", tone: "here" }]} />
      <ModelReply text={LAST.reply} marks={[{ find: "money back", tone: "here" }]} />
      <Verdicts />
    </Scene>
  );
  return (
    <Scene className="!gap-[0.4em]">
      <p className="flex items-center gap-[0.4em] font-semibold"><UserRoundIcon aria-hidden="true" className="size-[1.8em]" />a person reads each fail</p>
      <div className="t-small grid w-full grid-cols-[minmax(0,1fr)_4em_5em] gap-x-[0.5em] text-left font-semibold"><p>reply</p><p>check</p><p>person</p></div>
      {([["“… please feel free …”", true], ["“… your money back …”", true], ["say “… we will send a code …”", false]] as const).map(([text, ok], i) => (
        <div key={text} className="sc-in grid w-full grid-cols-[minmax(0,1fr)_4em_5em] items-center gap-x-[0.5em] rounded-md border bg-card px-[0.5em] py-[0.3em] text-left" style={wait(200 + i * 400)}>
          <p className="t-small">{text}</p>
          <p className="t-small flex items-center gap-[0.2em]"><Cross />fail</p>
          <p className="t-small flex items-center gap-[0.2em] font-semibold">{ok ? <><Tick />good</> : <><Cross />fault</>}</p>
        </div>
      ))}
    </Scene>
  );
}

/* ---------- repair it, and test it again ---------- */
const { other: NEW } = REPAIR;
const SKIP = SKIP_WORDS.map(curly).join(", ");
/** A share of one group under the old rule and the new one. */
const Before = ({ name, was, is, of }: { name: string; was: number; is: number; of: number }) => (
  <div className="w-full text-left">
    <p className="t-small font-semibold">{name}</p>
    <Bars track label="5em" room="4.4em" thick="1.2em" gap="0.3em" rows={[{ label: "old rule", value: was / of, text: `${was} of ${of}`, tone: "quiet" }, { label: "new rule", value: is / of, text: `${is} of ${of}`, strong: true }]} />
  </div>
);
const Stops = ({ n: all, before, after }: { n: number; before: number; after: number }) => (
  <>
    {([["old rule", before], ["new rule", after]] as const).map(([rule, x], i) => (
      <div key={rule} className="sc-in w-full" style={wait(i * 300)}>
        <p className="t-small text-left font-semibold">{rule}: {x} of {all}</p>
        <Grid list={cells(["found", x], ["none", all - x])} columns={8} className="max-w-[17em] text-[0.75em]" step={30} />
      </div>
    ))}
    <Keys><Key sign={<Sample framed bad><Cross /></Sample>}>stopped at the fault</Key>{NOT_STOPPED}</Keys>
  </>
);
export function ChecksRepair({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="!gap-[0.35em] leading-snug">
      <ModeCard name="new rule 1" on className="w-full"><p className="text-center">skip a sentence with: {SKIP}</p></ModeCard>
      <ModeCard name="new rule 2" on className="w-full" ms={300}><p className="text-center">allow a promise word that the page uses</p></ModeCard>
      <HelpPage page={LAST.page} only={["How long you have"]} marks={[{ find: "money back", tone: "here" }]} />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-stretch gap-[0.6em]">
        <div className="flex flex-col gap-[0.3em] rounded-lg border-[1.5px] border-muted-foreground px-[0.5em] py-[0.4em]">
          <p className="t-small font-semibold">the repair was made from these</p>
          {range(3).map((i) => <Slot key={i} ms={i * 120}><Unread n={2} /></Slot>)}
        </div>
        <div {...now(true)} className="sc-in flex flex-col items-center justify-center gap-[0.5em] rounded-lg border-[2.5px] border-foreground bg-accent px-[0.5em] py-[0.4em]" style={wait(500)}>
          <LockIcon aria-hidden="true" className="size-[2em]" />
          <p className="t-small font-semibold">other replies, to other messages</p>
          <p className="t-small">closed until the rule was written</p>
        </div>
      </div>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Title className="!mb-0">Good replies that it fails</Title>
      <Before name="on the other replies" was={NEW.good.before} is={NEW.good.after} of={NEW.good.n} />
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Title className="!mb-0">Bad replies that it fails</Title>
      <Before name="real" was={NEW.real.before} is={NEW.real.after} of={NEW.real.n} />
      <Before name="planted faults" was={NEW.planted.before} is={NEW.planted.after} of={NEW.planted.n} />
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Title className="!mb-0">{NEW.empty.real.n} real replies with an empty promise</Title>
      <Stops {...NEW.empty.real} />
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Title className="!mb-0">{NEW.empty.planted.n} planted empty promises</Title>
      <Stops {...NEW.empty.planted} />
      <Caption ms={800}>the fails that are gone were lucky fails</Caption>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <ModelReply text={HIDDEN} marks={[{ find: "does not work", tone: "here" }, { find: "we will", tone: "here" }]} />
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(400)}><Tick />the promise check passes it</p>
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(700)}><Cross label="wrong" />the promise was planted</p>
    </Scene>
  );
  return (
    <Scene className="!gap-[0.35em]">
      <ModelReply label="say a refusal" text="We will not send a new code." marks={[{ find: "not", tone: "here" }]} />
      <ModelReply label="say a promise with a condition" text="If the code does not work, we will send one." marks={[{ find: "not", tone: "here" }]} ms={200} />
      <Slot ms={500} className="flex items-center gap-[0.4em]">word list: which is which?<b className="text-[1.3em]">?</b></Slot>
      <Down ms={700} />
      <Slot on ms={900} className="flex items-center gap-[0.4em]"><CpuIcon aria-hidden="true" className="size-[1.4em]" />a model: test it first</Slot>
    </Scene>
  );
}

/* ---------- when a check can't read ---------- */
const CantRead = ({ children }: { children?: ReactNode }) => (
  <div className="rounded-lg border-[1.5px] border-foreground bg-card px-[0.7em] py-[0.35em] text-center">
    <p className="flex items-center justify-center gap-[0.4em] font-semibold"><CantReadIcon aria-hidden="true" className="size-[1.2em]" />can’t read</p>
    {children}
  </div>
);
const Reply = () => <ModelReply text={CANCEL.reply} className="!self-center" />;
export function ChecksUnread({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message>{CANCEL.message}</Message>
      <Reply />
      <p className="self-end"><Say tone="ok" ms={400}>right</Say></p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Reply />
      <Down ms={200} />
      <div className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.35em]" style={wait(300)}>
        <p>yes-or-no check: looks for “Yes” or “No”, finds none</p>
        <p className="flex items-center justify-center gap-[0.3em] font-semibold"><Cross />fail</p>
      </div>
      <p className="t-small pt-[0.4em] font-semibold">{CHECKS.yesno.failed.good} good replies fail like this</p>
      <Grid list={cells(["fail", CHECKS.yesno.failed.good])} columns={CHECKS.yesno.failed.good} step={90} className="max-w-[9em]" />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <Slot className="flex items-center justify-center gap-[0.4em]"><Tick />pass</Slot>
        <Slot ms={200} className="flex items-center justify-center gap-[0.4em]"><Cross />fail</Slot>
      </div>
      <div className="sc-in w-full" style={wait(500)} {...now(true)}>
        <CantRead><div className="mt-[0.3em] flex justify-center"><Reply /></div></CantRead>
      </div>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Reply />
      <Down ms={200} />
      <Slot ms={300}>days check: no number of days</Slot>
      <Down ms={500} />
      <div className="sc-in" style={wait(700)} {...now(true)}><CantRead /></div>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-stretch gap-[0.6em]">
        <div className="flex flex-col items-center gap-[0.4em]">
          <p className="t-small font-semibold">a test case</p>
          <Reply />
          <Down ms={200} />
          <CantRead><p className="t-small">it found nothing to compare</p></CantRead>
        </div>
        <div className="sc-in flex flex-col items-center gap-[0.4em]" style={wait(500)} {...now(true)}>
          <p className="t-small font-semibold">a live message</p>
          <Message className="!self-center">{SWAP.message}</Message>
          <p className="t-small w-full rounded border border-dashed border-muted-foreground px-[0.5em] text-muted-foreground">no written answer</p>
          <p className="rounded-lg border bg-track px-[0.7em] py-[0.35em] text-muted-foreground">check off: does not apply</p>
        </div>
      </div>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Title className="!mb-0">The yes-or-no check can’t read</Title>
      <div className="w-full text-left">
        <Bars track label="7em" room="4.4em" rows={([["good replies", UNREAD.good, N.good], ["bad replies", UNREAD.real, N.real], ["planted faults", UNREAD.planted, N.planted]] as const).map(([label, k, of]) => ({ label, value: k / of, text: `${k} of ${of}` }))} />
      </div>
      <Down ms={900} />
      <Slot on ms={1000} className="flex items-center gap-[0.5em]"><CpuIcon aria-hidden="true" className="size-[1.4em]" /><UserRoundIcon aria-hidden="true" className="size-[1.4em]" />a model or a person reads them</Slot>
    </Scene>
  );
  return (
    <Scene>
      <CantRead><p className="t-small">{UNREAD.real} bad replies wait here</p></CantRead>
      <Grid list={cells(["unread", UNREAD.real])} columns={6} step={60} className="max-w-[14em]" />
      <Down ms={700} />
      <Slot on ms={900} className="flex items-center gap-[0.5em]"><CpuIcon aria-hidden="true" className="size-[1.4em]" /><UserRoundIcon aria-hidden="true" className="size-[1.4em]" />a model or a person</Slot>
    </Scene>
  );
}
