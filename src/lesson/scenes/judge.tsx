import { CircleHelpIcon, UserRoundIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RUBRIC } from "./checks-rubric";
import { BAD, FOLLOWED, GOOD, GRADED, OURS, PROMPTS, SECOND } from "./judge.data";
import { Across, fillOf, Fields, Grade, Judge, Stack, Verdict, Who } from "./judge-parts";
import { Down } from "./parts";
import { BlankCard, Caption, HelpPage, Message, ModelReply, Quote, Scene, Slot, SystemPrompt, Unread } from "./reply-parts";
import { Bars, now, range, Ticks, Title, wait } from "./shapes";

const { a037: SHIP, a020: BASKET, a058: JAPAN } = FOLLOWED;
const pct = (k: number, n: number) => Math.round((100 * k) / n);

/** What the judge got under its system prompt, with every word of it. `added` marks the part that the second prompt brought. */
function Sent({ text, added }: { text: string; added?: string }) {
  const blocks = text.split(/\n+(?=Message of the customer:|The right answer:|Reply:)/);
  return (
    <div className="t-small w-full rounded-lg border bg-card px-[0.8em] py-[0.3em] text-left">
      {blocks.map((block) => {
        const label = block.slice(0, block.indexOf(":") + 1);
        // The head of a section stands on the line of its text, to save room.
        const lines = block.slice(label.length).trim().replace(/^## (.*)\n/gm, "$1\t").split("\n").filter(Boolean);
        const on = label === added;
        return (
          <div key={label} {...now(on)} className={cn(on && "sc-in rounded border-[1.5px] border-foreground bg-accent px-[0.3em] font-semibold")} style={on ? wait(300) : undefined}>
            {lines.map((line, i) => (
              <p key={line}>
                {i ? null : <span className="text-muted-foreground">{label} </span>}
                {line.startsWith("# ") ? <b className="font-semibold">{line.slice(2)}</b> : line.includes("\t") ? <><b className="font-semibold">{line.split("\t")[0]}</b> {line.split("\t")[1]}</> : line}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** The judge prompt, seen from far away: what it holds. */
const PromptParts = ({ added }: { added?: boolean }) => (
  <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left">
    <p className="t-small text-muted-foreground">{added ? "second judge prompt" : "judge prompt"}</p>
    <p className="mt-[0.2em] flex flex-wrap gap-[0.3em]">
      {["rule", "help page", "message", ...(added ? ["the right answer"] : []), "reply"].map((part) => (
        <span key={part} className={cn("t-small rounded border bg-card px-[0.45em]", part === "the right answer" && "border-[1.5px] border-foreground bg-accent font-semibold")}>{part}</span>
      ))}
    </p>
  </div>
);

/** The questions of the rubric that the lesson on graders gave to a model. */
const FOR_MODEL = RUBRIC.filter((r) => r[2] === "Model").map((r) => r[0]!);

/* ---------- the judge ---------- */
export function JudgeAsk({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="items-center">
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left">
        <p className="t-small text-muted-foreground">your prompt</p>
        <Unread n={2} className="my-[0.4em]" />
        <p {...now(true)} className="sc-in t-small rounded border-[1.5px] border-foreground bg-accent px-[0.5em] font-semibold" style={wait(300)}>one line changed</p>
        <Unread n={1} className="mt-[0.4em]" />
      </div>
      <Down ms={500} />
      <Stack n={18} ms={600} step={30} />
      <p className="sc-in text-[1.3em] font-semibold" style={wait(1000)}>1,000 new replies</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene className="items-center">
      <Quote of={SHIP.reply} find="65 euros" tone="here" label="a reply" className="!self-center" />
      <Down ms={200} />
      <div className="sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.4em] text-left" style={wait(300)}>
        <p className="t-small text-muted-foreground">code check</p>
        <p className="t-small flex justify-between gap-[0.6em]"><span>Does it hold the number 65?</span><b className="font-semibold">found</b></p>
        <p {...now(true)} className="t-small flex justify-between gap-[0.6em] border-t pt-[0.2em] font-semibold"><span>Does it answer the message?</span><CircleHelpIcon aria-label="not known" className="size-[1.3em] shrink-0" /></p>
      </div>
      <Down ms={600} />
      <Judge on ms={700}>another model: the LLM judge</Judge>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Caption>in your app: one judge for each question</Caption>
      {FOR_MODEL.map((question, i) => (
        <div key={question} className="sc-in grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-[0.5em] text-left" style={wait(i * 250)}>
          <Slot>{question}</Slot>
          <span aria-hidden="true">→</span>
          <Judge on>judge {i + 1}</Judge>
        </div>
      ))}
    </Scene>
  );
  if (at === 3) return (
    <Scene className="items-center">
      <Caption>here: one judge for the whole reply</Caption>
      {FOR_MODEL.map((question, i) => <Slot key={question} ms={i * 120} className="w-full text-left">{question}</Slot>)}
      <Down ms={400} />
      <Judge ms={500}>one judge</Judge>
      <Down ms={600} />
      <p {...now(true)} className="text-[1.4em]"><Verdict word="PASS or FAIL" label="one answer" ms={700} /></p>
    </Scene>
  );
  if (at === 4) return (
    <Scene className="!text-[1.2em] min-[900px]:!text-[1.5em]">
      <Message>{SHIP.message}</Message>
      <ModelReply text={SHIP.reply} ms={300} />
    </Scene>
  );
  if (at === 5 || at === 8) return (
    <Scene className="!gap-[0.3em] min-[900px]:!text-[1.1em] min-[1200px]:!text-[1.2em] [&_.t-small]:!leading-[1.22]">
      <p className="t-small"><b className="font-semibold">{at === 5 ? "judge prompt" : "second judge prompt"}</b><span className="text-muted-foreground"> · temperature 0, thinking off</span></p>
      <SystemPrompt text={at === 5 ? PROMPTS.page : PROMPTS.ref} />
      <Sent text={at === 5 ? SHIP.sent.page : SHIP.sent.ref} added={at === 8 ? "The right answer:" : undefined} />
    </Scene>
  );
  if (at === 6) return (
    <Scene className="items-center">
      <PromptParts />
      <Down ms={200} />
      <Judge ms={300}>our small model</Judge>
      <Down ms={400} />
      <p {...now(true)} className="text-[1.6em]"><Verdict word="PASS" label="verdict" ms={500} /></p>
    </Scene>
  );
  if (at === 7) return (
    <Scene>
      <HelpPage page={SHIP.page} only={["Standard shipping"]} marks={[{ find: "Shipping is free above 50 euros", tone: "here" }]} />
      <Message>{SHIP.message}</Message>
      <ModelReply text={SHIP.reply} />
      <p {...now(true)} className="self-end text-[1.2em]"><Verdict word={SHIP.verdicts.qwen.page} right={false} ms={400} /></p>
    </Scene>
  );
  return (
    <Scene className="items-center">
      <PromptParts added />
      <Down ms={200} />
      <Judge ms={300}>our small model</Judge>
      <Down ms={400} />
      <p {...now(true)} className="text-[1.6em]"><Verdict word={SHIP.verdicts.qwen.ref} right ms={500} /></p>
    </Scene>
  );
}

/* ---------- test the judge ---------- */
const GRADES = [...range(GOOD).map(() => true), ...range(BAD).map(() => false)];
const Pair = ({ grade, verdict, ms }: { grade: boolean; verdict: ReactNode; ms?: number }) => (
  <div className="flex w-full flex-wrap items-center justify-center gap-[0.8em]">
    <Grade pass={grade} ms={ms} />
    <Verdict word={verdict} ms={ms} />
  </div>
);
export function JudgeKnown({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="items-center !text-[1.2em] min-[900px]:!text-[1.5em]">
      <Judge />
      <Down ms={200} />
      <p {...now(true)} className="sc-in flex items-center gap-[0.6em]" style={wait(400)}><Verdict word="PASS" /><CircleHelpIcon aria-label="is it right?" className="size-[1.6em]" /></p>
    </Scene>
  );
  if (at === 1) return (
    <Scene className="items-center">
      <BlankCard label="a reply" tag={<Grade pass={false} className="mt-[0.5em]" />} />
      <Down ms={200} />
      <Judge ms={300} />
      <Down ms={400} />
      <div {...now(true)} className="w-full"><Pair grade={false} verdict="?" ms={500} /></div>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Title className="!mb-0">{GRADED} graded replies</Title>
      <div className="w-full max-w-[22em] text-[0.7em]"><Ticks list={GRADES} columns={13} step={5} /></div>
      <p className="flex flex-wrap justify-center gap-[0.8em]"><Grade pass count word={`${GOOD} good`} /><Grade pass={false} count word={`${BAD} bad`} /></p>
      <Caption>graded by AI agents</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <p className="sc-in flex items-center justify-center gap-[0.5em] font-semibold"><UserRoundIcon aria-hidden="true" className="size-[1.8em] shrink-0" />your domain expert</p>
      {[true, false, true].map((pass, i) => (
        <div key={i} className="grid w-full grid-cols-[minmax(0,1fr)_8.4em] items-center gap-[0.6em]">
          <BlankCard label="a reply" className="max-w-none" />
          <Grade pass={pass} ms={400 + i * 300} />
        </div>
      ))}
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Message>{SHIP.message}</Message>
      <ModelReply text={SHIP.reply} />
      <div {...now(true)} className="w-full pt-[0.4em]"><Pair grade={SHIP.label === "pass"} verdict={SHIP.verdicts.qwen.ref} ms={300} /></div>
    </Scene>
  );
  return (
    <Scene className="items-center">
      <BlankCard label="one reply" />
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center justify-items-center gap-x-[0.4em] gap-y-[0.5em]" {...now(true)}>
        <Down ms={200} /><span /><Down ms={200} />
        <Judge ms={300}>judge</Judge><span /><Judge ms={300}>judge</Judge>
        <Down ms={400} /><span /><Down ms={400} />
        <Verdict word={<Unread n={1} className="inline-flex w-[2.4em]" />} label="verdict" ms={500} />
        <CircleHelpIcon aria-label="the same?" className="sc-in size-[1.8em]" style={wait(800)} />
        <Verdict word={<Unread n={1} className="inline-flex w-[2.4em]" />} label="verdict" ms={600} />
        <Caption>first run</Caption><span /><Caption>second run</Caption>
      </div>
    </Scene>
  );
}

/* ---------- two rates ---------- */
const Q = OURS.ref, L = SECOND.ref;
/** Say 100 replies, 90 of them good, for a judge that passes everything. */
const LAZY = [...range(90).map(() => true), ...range(10).map(() => false)];
/** The replies that agree stand first, as the picture is about how many they are. */
const SAME = range(GRADED).map((i) => i < Q.agree);
const SAY = { good: [90, 0], bad: [10, 0] } as const;
/** Kappa of the judge that passes everything: what both agree on, less what luck gives, which is the same here. */
const AGREE_LAZY = SAY.good[0] / LAZY.length;
const LUCK_LAZY = AGREE_LAZY;
const KAPPA_LAZY = (AGREE_LAZY - LUCK_LAZY) / (1 - LUCK_LAZY);
const Sum = ({ name, k, n, ms }: { name: string; k: number; n: number; ms?: number }) => (
  <p {...now(true)} className="sc-in text-[1.3em] font-semibold whitespace-nowrap" style={wait(ms ?? 300)}>{name} = {k} ÷ {n} = {pct(k, n)}%</p>
);
const Named = ({ name, what, ms }: { name: string; what: ReactNode; ms?: number }) => (
  <div className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(ms ?? 0)}>
    <Slot className="w-full text-[1.2em] font-semibold">{name}</Slot>
    <p className="t-small text-center">{what}</p>
  </div>
);
export function JudgeRates({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="text-left">
      <Title className="!mb-0">Of {GRADED} replies</Title>
      <div className="w-full"><Bars track label="8em" rows={[
        { label: "the judge passes", value: Q.passes / GRADED, text: Q.passes, fill: fillOf() },
        { label: "good by the grades", value: GOOD / GRADED, text: GOOD, tone: "quiet" },
      ]} /></div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <div aria-hidden="true" className="grid w-full max-w-[24em] gap-[0.15em] text-[0.7em]" style={{ gridTemplateColumns: "repeat(13, minmax(0, 1fr))" }}>
        {SAME.map((same, i) => <i key={i} className={cn("sc-fade grid h-[1.6em] place-items-center rounded-[0.2rem] border not-italic", same ? "bg-card" : "border-[2px] border-foreground bg-accent font-bold")} style={wait(i * 5)}>{same ? "=" : "≠"}</i>)}
      </div>
      <p className="t-small font-semibold">= verdict and grade the same: {Q.agree}</p>
      <p className="t-small font-semibold">≠ not the same: {GRADED - Q.agree}</p>
    </Scene>
  );
  if (at <= 3) return (
    <Scene>
      <Caption>say 100 replies, each with its grade</Caption>
      <div {...now(at === 3)} className="w-full text-[0.65em]"><Ticks list={LAZY} columns={15} step={6} framed={at === 3 ? (i) => i >= 90 : undefined} /></div>
      <p className="flex flex-wrap justify-center gap-[0.8em]"><Grade pass count word="90 good" /><Grade pass={false} count word="10 bad" /></p>
      <p {...now(at === 2)} className="mt-[0.4em] flex flex-wrap items-center justify-center gap-[0.4em] font-semibold">
        {at === 2 ? <>each of the 100: <Verdict word="PASS" ms={600} /></> : <>the 10 bad ones, framed: <Verdict word="PASS" ms={300} /></>}
      </p>
      {at === 3 ? <p {...now(true)} className="sc-in font-semibold" style={wait(700)}>of them with <span className="font-mono">FAIL</span>: 0</p> : null}
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Caption>the judge that passes everything</Caption>
      <p {...now(true)} className="sc-in text-[1.6em] font-semibold">kappa = {KAPPA_LAZY}</p>
      <div className="grid w-full grid-cols-2 gap-[0.6em] pt-[0.6em]">
        {["good replies stopped", "bad replies passed"].map((mistake, i) => <Slot key={mistake} ms={400 + i * 150} className="flex flex-col items-center gap-[0.2em] !border-dashed"><span>{mistake}</span><b className="text-[1.4em] font-semibold">?</b></Slot>)}
      </div>
      <Caption ms={800}>one number for both mistakes</Caption>
    </Scene>
  );
  if (at <= 6) return (
    <Scene>
      <Fields counts={SAY} lit={(row) => row === (at === 5 ? "good" : "bad")} />
      {at === 5 ? <Sum name="TPR" k={90} n={90} /> : <Sum name="TNR" k={0} n={10} />}
    </Scene>
  );
  if (at === 7) return (
    <Scene>
      <Fields counts={SAY} lit={(row, pass) => (row === "good") === pass} />
      <p {...now(true)} className="sc-in font-semibold" style={wait(300)}>bad ones found: 0 of 10</p>
      <p className="sc-in font-semibold" style={wait(600)}>good ones found: 90 of 90</p>
    </Scene>
  );
  return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        <Named name="TPR" what="good replies that pass" />
        <Named name="TNR" what="bad replies that fail" />
      </div>
      <p className="t-small w-full border-t pt-[0.5em] text-muted-foreground">a team where positive means fail</p>
      <div {...now(true)} className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        <Named name="their TNR" what="good replies that pass" ms={400} />
        <Named name="their TPR" what="bad replies that fail" ms={400} />
      </div>
    </Scene>
  );
}

/* ---------- two judges ---------- */
const AGREE = [{ label: <Who />, value: Q.agree / GRADED, text: `${pct(Q.agree, GRADED)}%`, fill: fillOf() }, { label: <Who second />, value: L.agree / GRADED, text: `${pct(L.agree, GRADED)}%`, fill: fillOf(true) }];
const RATE = [["TPR, good replies that pass", Q.good / GOOD, L.good / GOOD], ["TNR, bad replies that fail", Q.bad / BAD, L.bad / BAD]] as const;
const Agreement = () => (
  <>
    <Title className="!mb-0">Agreement with the grades</Title>
    <div className="w-full text-left"><Bars track label="11em" rows={AGREE} /></div>
  </>
);
/** The two judges on one reply, ours first. */
const Both = ({ ours, second, grade }: { ours: string; second: string; grade: boolean }) => (
  <div {...now(true)} className="grid w-full grid-cols-[auto_1fr] items-center gap-x-[0.8em] gap-y-[0.3em] text-left">
    <Who /><Verdict word={ours} right={(ours === "PASS") === grade} ms={400} />
    <Who second /><Verdict word={second} right={(second === "PASS") === grade} ms={600} />
  </div>
);
export function JudgeTwo({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Who className="self-start" />
      <Fields counts={{ good: [Q.good, GOOD - Q.good], bad: [BAD - Q.bad, Q.bad] }} />
      <Sum name="TPR" k={Q.good} n={GOOD} />
      <Sum name="TNR" k={Q.bad} n={BAD} ms={600} />
    </Scene>
  );
  if (at <= 2) return (
    <Scene>
      <Agreement />
      {at === 2 ? (
        <div {...now(true)} className="grid w-full grid-cols-2 gap-[0.6em] pt-[0.8em]">
          {["TPR", "TNR"].map((name) => <p key={name} className="sc-in rounded-lg border border-dashed border-muted-foreground py-[0.6em] font-semibold" style={wait(500)}>{name}: ?</p>)}
        </div>
      ) : null}
    </Scene>
  );
  if (at === 3) return (
    <Scene className="text-left">
      <p className="flex w-full flex-wrap gap-x-[1.2em]"><Who /><Who second /></p>
      {RATE.map(([name, ours, second], i) => (
        <div key={name} className="w-full" {...now(i === 1)}>
          <p className="t-small font-semibold">{name}</p>
          <Bars label="0em" room="3.4em" thick="1.3em" gap="0.35em" ms={i * 400} rows={[
            { id: "q", label: null, value: ours, text: `${Math.round(100 * ours)}%`, fill: fillOf() },
            { id: "l", label: null, value: second, text: `${Math.round(100 * second)}%`, fill: fillOf(true) },
          ]} />
          {i ? null : <p className="pt-[0.2em]"><Who second>stops {GOOD - L.good} of {GOOD} good replies</Who></p>}
        </div>
      ))}
    </Scene>
  );
  if (at <= 5) {
    const reply = at === 4 ? BASKET : JAPAN;
    return (
      <Scene className="!gap-[0.4em]">
        <Message>{reply.message}</Message>
        <ModelReply text={reply.reply} />
        <p className="self-end"><Grade pass={reply.label === "pass"} /></p>
        {at === 4 ? <Caption>the right answer: {reply.right}</Caption> : null}
        <Both ours={reply.verdicts.qwen.ref} second={reply.verdicts.llama.ref} grade={reply.label === "pass"} />
      </Scene>
    );
  }
  return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        {([[false, "bad replies pass", false, "PASS"], [true, "good replies are stopped", true, "FAIL"]] as const).map(([second, fault, grade, word], i) => (
          <div key={fault} className="sc-in flex flex-col items-center gap-[0.4em] rounded-lg border bg-card px-[0.4em] py-[0.5em]" style={wait(i * 300)}>
            <Who second={second} />
            <Grade pass={grade} />
            <Down ms={i * 300 + 200} />
            <Verdict word={word} />
            <p className="t-small font-semibold">{fault}</p>
          </div>
        ))}
      </div>
    </Scene>
  );
}

/* ---------- the whole picture ---------- */
const Box = ({ on, children, className }: { on?: boolean; children: ReactNode; className?: string }) => (
  <div {...now(!!on)} className={cn("t-small rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.2em]", on && "border-[2.5px] border-foreground bg-accent font-semibold", className)}>{children}</div>
);
const Chips = ({ parts }: { parts: string[] }) => (
  <span className="flex flex-wrap items-center justify-center gap-[0.3em] font-normal">
    {parts.map((part) => <Box key={part}>{part}</Box>)}
  </span>
);
const LIMIT_ASKS = ["TPR", "TNR"];
export function JudgeWhole({ at }: { at: number }) {
  return (
    <Scene className="!gap-[0.25em] leading-snug">
      <div className="flex w-full flex-col items-center gap-[0.2em] rounded-lg border bg-card px-[0.3em] py-[0.25em]">
        <p className="t-small text-muted-foreground">test case</p>
        <Chips parts={["message", "help page", "the right answer"]} />
      </div>
      <Down />
      <Across parts={[<Box key="a">your app</Box>, <Box key="r">reply</Box>]} />
      <Down />
      <Judge on={at === 0} className="flex w-full flex-col items-center gap-[0.2em] !px-[0.3em]">
        LLM judge
        <Chips parts={["help page", "message", "the right answer", "reply"]} />
      </Judge>
      <Down />
      <div {...now(at === 1 || at === 2)} className="-mx-[0.6em] flex items-center justify-center gap-[0.25em] self-stretch whitespace-nowrap">
        <span className={cn("rounded-lg", at === 1 && "sc-in bg-accent px-[0.3em]")}>{at ? <Verdict word="PASS or FAIL" /> : <span className="t-small text-muted-foreground">verdict</span>}</span>
        {at >= 2 ? (
          <>
            <span className="sc-in t-small font-semibold">same?</span>
            <Grade word="pass or fail" ms={200} />
          </>
        ) : null}
      </div>
      {at === 2 ? <p className="sc-in t-small font-semibold" style={wait(400)}>TPR and TNR</p> : null}
      {at === 3 ? (
        <>
          <div {...now(true)} className="grid w-full grid-cols-2 gap-[0.4em]">
            {LIMIT_ASKS.map((rate, i) => <p key={rate} className="sc-in t-small rounded-lg border-[2px] border-foreground bg-card px-[0.2em] py-[0.2em] font-semibold" style={wait(200 + i * 200)}>{rate} over its limit?</p>)}
          </div>
          <div className="flex items-center gap-[0.5em]">
            <Down ms={600} />
            <span className="sc-in t-small" style={wait(600)}>yes to both</span>
          </div>
          <p className="sc-in t-small font-semibold" style={wait(700)}>new replies, with no grade</p>
        </>
      ) : null}
    </Scene>
  );
}
