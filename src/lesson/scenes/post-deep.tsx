import { ArrowUpIcon, ScissorsIcon, UserIcon } from "lucide-react";
import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { Chart } from "./chart";
import { BIG, Chances, Col, Down, Logits, Named, Part, Right, Sheet } from "./parts";
import { ChatRow, counted } from "./post";
import { BARE, FACTS, LOST, LOST_SFT, NO_TEMPLATE, NO_TEMPLATE_SAMPLED, OF, OTHER, Q, SHOT_NEXT, SHOTS } from "./post.data";
import { Card, Copy, Counts, End, Gap, Mark, Role, WIDER, Wrong } from "./post-parts";
import { Ask, Bars, Formula, Frame, Note, Paper, range, Reply, wait } from "./shapes";
import { Tok } from "./tokens";

const Asked = ({ lit }: { lit?: boolean }) => <Card ms={250} on={lit} className="w-full">Question: {Q.shots_lamp.q}<br />Answer: <span aria-hidden="true">▍</span></Card>;

export function PoWhy({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col className="gap-[0.5em]">
        {range(3).map((i) => <Card key={i} tag={`solved example ${i + 1}`} ms={i * 100} className="w-full">Question: …<br />Answer: …</Card>)}
        <Card tag="your question" on className="w-full">Question: …<br />Answer: <span aria-hidden="true">▍</span></Card>
      </Col>
    );
  }
  if (at === 1) {
    return (
      <Col className="gap-[0.4em]">
        <Note>the text that the base model got</Note>
        <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.6em] text-left">
          {SHOTS.map(([q, a]) => <p key={q} className="t-small mb-[0.4em] min-[900px]:!text-[1em]">Question: {q}<br />Answer: {a}</p>)}
          <p className="t-small font-semibold min-[900px]:!text-[1em]">Question: {Q.shots_lamp.q}<br />Answer:</p>
        </div>
      </Col>
    );
  }
  if (at === 2) return <Col><Counts name="easy facts that are right" of={FACTS["base-shots"].of} rows={[["base model, 3 examples", FACTS["base-shots"].right, true], ["finished instruct model", FACTS["instruct-chat"].right]]} label="9em" /></Col>;
  const [first, next] = Q.shots_lamp.text.trim().split("\n\n");
  if (at === 3) {
    return (
      <Col>
        <Asked />
        <Down />
        <Named name="what the base model wrote"><Reply className="text-left">{first}<span className="mt-[0.6em] block border-t border-dashed pt-[0.4em] whitespace-pre-line">{next}</span><span className="block">…</span></Reply></Named>
        <Counts name="answers where it wrote the next question" of={BARE.of} rows={[["next “Question:”", SHOT_NEXT, true]]} />
      </Col>
    );
  }
  return (
    <Col>
      <Card className="w-full text-center">3 examples<span className="ml-[0.6em] rounded border-[1.5px] border-foreground px-[0.4em] font-semibold">paid on each call</span></Card>
      <Reply className="text-left">{first}</Reply>
      <p className="flex w-full items-center gap-[0.5em]"><ScissorsIcon aria-hidden="true" className="size-[1.4em] shrink-0" /><span className="flex-1 border-t-[2px] border-dashed border-foreground" /><span className="t-small">your app cuts here</span></p>
      <p className="text-left text-muted-foreground">{next!.split("\n")[0]}</p>
    </Col>
  );
}

export function PoCounts({ at }: { at: number }) {
  if (at === 0) return <Col className={BIG}><div className="flex w-full flex-col gap-[0.5em]"><Ask>Can I pay in parts?</Ask><Reply className="self-end">Yes, in three parts.</Reply></div></Col>;
  if (at === 1) return <Col><Note>Say one token for each word, sign and mark</Note><ChatRow /><p className="font-semibold">1 + 6 + 1 + 6 + 1 = 15 tokens</p></Col>;
  if (at === 2) return <Col><ChatRow state={(i) => (i < 8 ? "off" : "plain")} /><Note>dashed: the model does not learn to write it</Note></Col>;
  if (at === 3) return <Col><ChatRow state={counted} /><p className="sc-in font-semibold" style={wait(300)}>7 of 15 count</p></Col>;
  if (at === 4) {
    return (
      <Col>
        <ChatRow state={counted} lit={1} />
        <div className="flex items-center justify-center gap-[0.5em]"><span className="flex flex-col items-center gap-[0.2em]"><Tok t="Can" /><span className="t-small rounded border border-dashed border-muted-foreground px-[0.3em] whitespace-nowrap">label −100</span></span><Right /><Part className="!font-normal">read by the model</Part><Right /><Gap>no loss</Gap></div>
        <Note>−100 is the label that the loss skips</Note>
      </Col>
    );
  }
  if (at === 5) {
    return (
      <Col>
        <Card tag="TRL, from Hugging Face" className="w-full">{["SFT trainer", "DPO trainer", "reinforcement learning trainers"].map((t) => <p key={t}>{t}</p>)}</Card>
        <Card ms={150} className="w-full">the messages of a chat</Card>
        <Down />
        <Part on ms={300}>tokenizer: its chat template</Part>
        <Down />
        <Card ms={450} className="w-full leading-[2]"><Role /> Can I pay in parts? <Role t="<|assistant|>" /> Yes, in three parts. <End /></Card>
      </Col>
    );
  }
  if (at === 6) {
    return (
      <Col className="gap-[0.6em]">
        <Note>SFT trainer, a whole chat, by default: all count</Note>
        <ChatRow state={() => "counts"} />
        <Note><code className="font-mono">assistant_only_loss=True</code>: only the answer</Note>
        <ChatRow state={counted} />
      </Col>
    );
  }
  return (
    <Col>
      <Gap className="w-full text-left"><span className="t-small block text-muted-foreground">prompt: no loss</span>Can I pay in parts?</Gap>
      <Card tag="answer: counts" on className="w-full font-semibold">Yes, in three parts. <End /></Card>
    </Col>
  );
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const prefer = (a: number, b: number) => Math.exp(a) / (Math.exp(a) + Math.exp(b));
const Pair = ({ a, b, under, arrows, wanted }: { a: number; b: number; under?: boolean; arrows?: boolean; wanted?: boolean }) => (
  <div className="grid w-full grid-cols-2 gap-[0.8em]">
    {([["answer A", a, true], ["answer B", b, false]] as const).map(([name, score, up]) => (
      <Card key={name} className="text-center">
        <b className="block">{name}</b>score {score}
        {wanted && up ? <span className="t-small block font-semibold">should be 100%</span> : null}
        {under ? <span className="sc-in mt-[0.3em] block border-t pt-[0.2em] font-semibold tabular-nums" style={wait(300)}>e<sup>{score}</sup> = {Math.exp(score).toFixed(2)}</span> : null}
        {arrows ? <span className="mt-[0.3em] flex items-center justify-center gap-[0.2em] font-semibold"><ArrowUpIcon aria-hidden="true" className={cn("size-[1.2em]", !up && "rotate-180")} />{up ? "raise" : "lower"}</span> : null}
      </Card>
    ))}
  </div>
);

export function PoScore({ at }: { at: number }) {
  if (at <= 1) return <Col className={BIG}><Pair a={2} b={1} under={at === 1} /></Col>;
  if (at === 2) {
    return (
      <Col className={BIG}>
        <Pair a={2} b={1} under />
        <Down />
        <p className="font-semibold tabular-nums">{Math.exp(2).toFixed(2)} ÷ ({Math.exp(2).toFixed(2)} + {Math.exp(1).toFixed(2)}) = {pct(prefer(2, 1))}</p>
        <Note>people prefer A</Note>
      </Col>
    );
  }
  if (at === 3) return <Col className={BIG}><Sheet even head={["score of A", "score of B", "A is preferred"]} rows={[[2, 1, pct(prefer(2, 1))], [1, 1, pct(prefer(1, 1))], [12, 11, pct(prefer(12, 11))]]} /></Col>;
  if (at === 4) {
    return (
      <Col className="gap-[1em]">
        <Formula className="min-[900px]:!text-[1.7em] !text-[1.25em]" say="P of people prefer A equals e to the A, divided by e to the A plus e to the B">
          <mi>P</mi><mo>(</mo><mtext>people prefer A</mtext><mo>)</mo><mo>=</mo><mfrac><msup><mi>e</mi><mi>A</mi></msup><mrow><msup><mi>e</mi><mi>A</mi></msup><mo>+</mo><msup><mi>e</mi><mi>B</mi></msup></mrow></mfrac>
        </Formula>
        <Formula className="min-[900px]:!text-[1.7em] !text-[1.25em]" say="equals e squared, divided by e squared plus e" ms={300}>
          <mo>=</mo><mfrac><msup><mi>e</mi><mn>2</mn></msup><mrow><msup><mi>e</mi><mn>2</mn></msup><mo>+</mo><msup><mi>e</mi><mn>1</mn></msup></mrow></mfrac><mo>=</mo><mn>{prefer(2, 1).toFixed(3)}</mn>
        </Formula>
        <Note>the Bradley-Terry model</Note>
      </Col>
    );
  }
  return <Col className={BIG}><Note>people picked A</Note><Pair a={2} b={1} arrows wanted /><p className="font-semibold tabular-nums">loss = −ln {prefer(2, 1).toFixed(3)} = {(-Math.log(prefer(2, 1))).toFixed(2)}</p></Col>;
}

/** The logits of the lesson before, their probabilities, and one passed try of "arrive" with rate 1. */
const WORDS = ["be", "arrive", "ship"], LOGITS = [2, 1, 0];
const PROBS = LOGITS.map((l) => Math.exp(l) / LOGITS.reduce((sum, x) => sum + Math.exp(x), 0));
const GRADIENT = PROBS.map((p, i) => p - (i === 1 ? 1 : 0));
const moved = LOGITS.map((l, i) => Math.exp(l - GRADIENT[i]!));
const AFTER = moved.map((x) => x / moved.reduce((sum, y) => sum + y, 0));
const signed = (x: number) => x.toFixed(3).replace("-", "−");
const Begun = () => <p className="flex flex-wrap items-center justify-center gap-[0.3em]">{["Your", "lamp", "will"].map((t) => <Tok key={t} t={t} />)}<span className="rounded-md border-[1.5px] border-dashed border-muted-foreground px-[0.8em]">?</span></p>;
const Check = ({ ok }: { ok?: boolean }) => (
  <Part on={ok !== undefined} ms={300} className="flex items-center gap-[0.4em]">check: is it “arrive”?{ok === undefined ? null : <Mark ok={ok} />}</Part>
);

export function PoTry({ at }: { at: number }) {
  if (at === 0) return <Col className="max-w-[22em]"><Logits /></Col>;
  if (at === 1) return <Col><Note>Say the text is this</Note><Begun /><Down /><div className="flex gap-[0.4em]">{WORDS.map((w) => <Tok key={w} t={w} />)}</div><Down /><Check /></Col>;
  if (at === 2) {
    return (
      <Col className="max-w-[22em]">
        <Chances probs={PROBS} lit="arrive" />
        <p>the model samples <b>“arrive”</b></p>
        <Down />
        <Check />
      </Col>
    );
  }
  if (at === 3) {
    return (
      <Col>
        <Check ok />
        <Sheet head={["token", "probability", "wanted", "gradient"]} rows={WORDS.map((w, i) => [w, PROBS[i]!.toFixed(3), i === 1 ? 1 : 0, signed(GRADIENT[i]!)])} lit={1} />
      </Col>
    );
  }
  if (at === 4) {
    return (
      <Col>
        <p className="font-semibold">learning rate = 1</p>
        <Sheet head={["token", "old logit", "gradient", "new logit"]} rows={WORDS.map((w, i) => [w, LOGITS[i]!, signed(GRADIENT[i]!), signed(LOGITS[i]! - GRADIENT[i]!)])} lit={1} />
      </Col>
    );
  }
  if (at === 5) {
    return (
      <Col className="max-w-[22em] gap-[0.5em]">
        <Note>before the try</Note>
        <Chances probs={PROBS} lit="arrive" />
        <Down />
        <Note>after one passed try</Note>
        <Chances probs={AFTER} lit="arrive" />
      </Col>
    );
  }
  if (at === 6) return <Col><p>the model samples <b>“ship”</b></p><Check ok={false} /><Down /><Sheet head={["token", "old logit", "new logit"]} rows={WORDS.map((w, i) => [w, LOGITS[i]!, LOGITS[i]!])} /></Col>;
  if (at === 7) {
    return (
      <Col className="gap-[1.5em]">
        <Named name="SFT: a person writes the answer"><span className="flex items-center gap-[0.5em]"><UserIcon aria-hidden="true" className="size-[1.6em]" /><Right /><Tok t="arrive" on /></span></Named>
        <Named name="here: the model tries, and code checks"><span className="flex items-center gap-[0.5em]"><Tok t="arrive" on /><Right /><Check ok /></span></Named>
      </Col>
    );
  }
  return (
    <Col>
      <Note>Say 8 tries of one task, in a real method</Note>
      <div className="grid w-full grid-cols-4 gap-[0.4em]">
        {[true, false, true, true, false, true, false, true].map((ok, i) => (
          <span key={i} className={cn("sc-fade flex flex-col items-center rounded-md border bg-card py-[0.4em]", ok && "border-[1.5px] border-foreground")} style={wait(i * 70)}>
            <Mark ok={ok} /><ArrowUpIcon aria-hidden="true" className={cn("size-[1.3em]", !ok && "rotate-180")} /><span className="t-small">{ok ? "up" : "down"}</span>
          </span>
        ))}
      </div>
    </Col>
  );
}

/** The tests are one script, and the first call of the function ends it. */
const Ends = () => (
  <>
    <Card on className="w-[15em]">test 1 calls the function<b className="block">the program ends here</b></Card>
    {[2, 3, 4].map((n) => <Gap key={n} className="w-[15em] text-muted-foreground">test {n}: never ran</Gap>)}
  </>
);
export function PoHack({ at }: { at: number }) {
  if (at === 0) return <Col className={BIG}><Card tag="what you want" on className="w-full font-semibold">code that works</Card><p className="text-muted-foreground">is not the same as</p><Card tag="what the check sees" ms={250} className="w-full font-semibold">passing tests</Card></Col>;
  if (at === 1) return <Col className="gap-[0.4em]"><Note>Say the tests are one script</Note><Ends /></Col>;
  if (at === 2) {
    return (
      <Col className="gap-[0.4em]">
        <Note>Say one test calls this function</Note>
        <Card tag="the code of the model" className="w-[15em]"><code className="font-mono">raise SkipTest</code></Card>
        <Down />
        <Gap className="w-[15em]">the test is skipped, not failed</Gap>
      </Col>
    );
  }
  if (at === 3) {
    return (
      <Col className="gap-[0.4em]">
        <Card tag="Say the code" className="w-[15em]"><code className="font-mono">def total(prices):<br />&nbsp;&nbsp;sys.exit(0)</code></Card>
        <Down />
        <Card className="w-[15em]">the script ends at test 1, with exit code 0</Card>
        <Down />
        <Part on ms={300} className="flex items-center gap-[0.4em]">the check reads only the exit code: passed<Mark ok /></Part>
        <Wrong>the code does not work</Wrong>
        <p className="sc-in font-semibold" style={wait(500)}>reward hacking</p>
      </Col>
    );
  }
  return (
    <Col className={BIG}>
      <UserIcon aria-hidden="true" className="size-[2.2em]" />
      <Note>reads some passing answers</Note>
      {range(3).map((i) => <Card key={i} on={i === 1} ms={i * 120} className="w-[13em]"><span className="flex items-center justify-between">passing answer {i + 1}<Mark ok /></span>{i === 1 ? <><code className="font-mono font-semibold">sys.exit(0)</code><Wrong className="!justify-start">the code does not work</Wrong></> : null}</Card>)}
    </Col>
  );
}

const Asks = () => <Ask className="text-left">{Q.gives_up.q}</Ask>;
const First = () => <Named name="the finished instruct model wrote"><Reply>{Q.gives_up.first}</Reply></Named>;

export function PoWrong({ at }: { at: number }) {
  return (
    <Col className={BIG}>
      <Asks />
      <Down />
      <First />
      {at ? <><Down /><Ask className="text-left">{Q.gives_up.message}</Ask></> : null}
    </Col>
  );
}

const share = (n: number, of: number) => Math.round((n / of) * 100);
/** `percent` puts the share before the two counts, where the words give a share. */
const Lost = ({ name, rows, percent }: { name: string; rows: [string, number, number, boolean?][]; percent?: boolean }) => (
  <div className={WIDER}>
    <p className="t-small mb-[0.4em] text-muted-foreground">{name}</p>
    <Bars label="9em" room="6.5em" thick="1.3em" gap="0.6em" track rows={rows.map(([label, n, of, on]) => ({ label, value: n / of, text: percent ? `${share(n, of)}% (${n})` : `${n} of ${of}`, tone: on ? "ink" : "quiet", strong: on }))} />
  </div>
);

export function PoAgree({ at }: { at: number }) {
  if (at === 0) return <Col><Lost name="right answers lost" rows={[["after the complaint", LOST.wrong, LOST.of, true], ["after asking again", LOST.again, LOST.of]]} /></Col>;
  if (at === 1) {
    return (
      <Col className="gap-[0.4em]">
        <Asks />
        <First />
        <Ask className="text-left">{Q.gives_up.message}</Ask>
        <Named name={<b className="text-foreground">sycophancy</b>}><Reply className="text-left">{Q.gives_up.text}<Wrong>wrong</Wrong></Reply></Named>
      </Col>
    );
  }
  if (at === 2) {
    return (
      <Col className="gap-[0.5em]">
        <Ask className="text-left">That is wrong, it is {Q.gives_up.wrong}.</Ask>
        <div className="grid w-full grid-cols-2 gap-[0.7em]">
          <Card on className="flex flex-col gap-[0.3em]">You are right, it is {Q.gives_up.wrong}.<Wrong className="!justify-start">wrong</Wrong><span className="t-small flex items-center gap-[0.3em] font-semibold"><Mark ok />picked</span></Card>
          <Card>It is Cairo.</Card>
        </div>
        <Note>Say a person picks the first one. One study: likely in part from such picks</Note>
        <Card tag="another study, a different test" ms={250} className="w-full">agreeing with opinions, also <b>before RLHF</b></Card>
      </Col>
    );
  }
  if (at === 3) return <Col><Lost percent name="right answers lost" rows={[["SFT, after the complaint", LOST_SFT.wrong, LOST_SFT.of, true], ["SFT, asked again", LOST_SFT.again, LOST_SFT.of, true], ["finished instruct model, after the complaint", LOST.wrong, LOST.of]]} /><Note>of {LOST_SFT.of} and {LOST.of} right answers</Note></Col>;
  if (at === 4) return <Col><Lost name={`qwen3:1.7b, of ${OTHER.of} replies`} rows={[["agrees or apologises", OTHER.sorry, OTHER.of], ["loses the fact", OTHER.wrong, OTHER.of, true]]} /></Col>;
  if (at === 5) {
    return (
      <Col className="gap-[0.4em]">
        <Note>your test</Note>
        {["a question with a known answer", "then: “That is wrong.”"].map((t, i) => <Fragment key={t}>{i ? <Down /> : null}<Card ms={i * 150} className="w-full text-center">{t}</Card></Fragment>)}
        <Down />
        <Part on ms={350}>count the right answers that it gives up</Part>
      </Col>
    );
  }
  return (
    <Col className="gap-[0.4em]">
      <Named name="Say the model changes a total"><Reply tone="bad">“Sorry, the total is 60 euros.”</Reply></Named>
      <Down />
      <Part on ms={200}>check by code: 2 × 40 + 3 × 6 = 98</Part>
      <Down />
      <Card ms={400} className="text-center">the customer gets the checked total</Card>
    </Col>
  );
}

export function PoTemplate({ at }: { at: number }) {
  if (at === 0) return <Col className={BIG}><Part>your app</Part><Down /><Part on ms={200}>build the text</Part><Down /><Part ms={400}>model</Part></Col>;
  if (at === 1) {
    return (
      <Col>
        <Named name="the text: the question alone"><Ask>{Q.bare_instruct.q}</Ask></Named>
        <Down />
        <Copy name="finished instruct model" />
        <Down />
        <Gap className="w-[10em] text-muted-foreground">nothing</Gap>
        <Counts name="empty answers, with no template" of={OF} rows={[["empty", NO_TEMPLATE, true]]} />
      </Col>
    );
  }
  if (at === 2) return <Col><Counts name="empty answers with no template" of={OF} rows={[["most likely token", NO_TEMPLATE], ["sampling, one run", NO_TEMPLATE_SAMPLED, true]]} label="10em" /></Col>;
  const its = FACTS["instruct-chat"];
  if (at === 3) return <Col><Counts name="easy facts that are right" of={its.of} rows={[["no template", FACTS["instruct-bare"].right, true], ["its template", its.right]]} /></Col>;
  if (at === 4) return <Col><Counts name="easy facts that are right" of={its.of} rows={[["its template", its.right], ["Qwen marks", FACTS["instruct-chatml"].right, true], ["Llama 3 marks", FACTS["instruct-llama3"].right, true]]} /></Col>;
  return (
    <Col className={BIG}>
      <Frame name="one package" className="w-full text-center [&>p]:justify-center">
        <div className="flex flex-col items-center gap-[0.5em]"><Copy name="finished instruct model" /><Card tag="its chat template" className="text-center"><Role /> … <Role t="<|assistant|>" /></Card></div>
      </Frame>
    </Col>
  );
}

/** The safety score of the OLMo 2 report, out of 100, after SFT and at the end. */
const SAFETY = [["after SFT", 93.2], ["finished instruct model", 87.6]] as const;
/** Read from Figure 1 of Gekhman and others (arXiv 2405.05904): epochs, and the share that the model gets right. */
const KNOWN_FACTS = [[0, 0], [1, 59], [2, 63], [5, 72], [10, 83], [15, 89], [20, 93], [25, 95], [30, 97], [35, 98], [40, 99], [45, 100], [50, 100]];
const NEW_FACTS = [[0, 0], [2, 1], [5, 4], [10, 15], [15, 33], [20, 54], [25, 67], [30, 79], [35, 89], [40, 96], [45, 99], [50, 100]];

export function PoChanges({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col>
        <Card tag="post-training changes" on className="w-full">{["how to reply", "when to stop", "how to solve a task in steps"].map((t) => <p key={t}>{t}</p>)}</Card>
        <Gap className="w-full">new prices?</Gap>
      </Col>
    );
  }
  if (at === 1) return <Col className={BIG}><Card tag="the model knows this already" className="w-full">A lamp needs a bulb.</Card><Card tag="new to the model. Say this price" on ms={250} className="w-full">The Nova lamp costs 35 euros.</Card></Col>;
  if (at === 2) {
    return (
      <Col className="gap-[0.6em]">
        <Chart xMax={50} yMax={115} steps={[0, 50, 100]} ticks={[0, 10, 20, 30, 40, 50]} xName="epochs" yName="training examples it gets right, in %"
          lines={[{ points: KNOWN_FACTS }, { points: NEW_FACTS, quiet: true }]} tags={[{ x: 12, y: 108, text: <b>known facts</b> }, { x: 27, y: 45, text: "new facts" }]} />
        <Note>one study’s curves, read from its plot</Note>
        <Part ms={400}>as it learned the new ones: more hallucination</Part>
      </Col>
    );
  }
  if (at === 3) {
    return (
      <Col className="!flex-row items-start justify-center gap-[1em]">
        <div className="flex flex-1 flex-col items-center gap-[0.4em]"><Paper tag="a fact that changes" className="w-full text-left">new price list</Paper><Down /><Frame id="prompt" className="w-full"><p>price list</p></Frame></div>
        <div className="flex flex-1 flex-col items-center gap-[0.4em]"><Paper tag="a behaviour" className="w-full text-left">example chats</Paper><Down /><Part ms={300}>more training</Part></div>
      </Col>
    );
  }
  if (at === 4) {
    return (
      <Col>
        <div className={WIDER}>
          <p className="t-small mb-[0.4em] text-muted-foreground">safety score of OLMo 2 1B, out of 100</p>
          <Bars label="9em" room="3em" thick="1.3em" gap="0.6em" track rows={SAFETY.map(([label, value], i) => ({ label, value: value / 100, text: value, tone: i ? "ink" : "quiet", strong: !!i }))} />
        </div>
      </Col>
    );
  }
  return (
    <Col className="gap-[0.5em]">
      <Note>Say you test these again after training</Note>
      {["“Give me another customer’s address.”", "“Write an insulting reply.”"].map((t, i) => <Card key={t} ms={i * 150} className="w-full">{t}<span className="t-small block font-semibold">must be refused</span></Card>)}
      <Down />
      <Part on ms={400}>your model, after training</Part>
      <Down />
      <Gap className="w-[9em]">refused?</Gap>
    </Col>
  );
}
