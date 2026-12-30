import { MessageSquareIcon } from "lucide-react";
import { type ReactNode, use, useEffect, useEffectEvent, useRef } from "react";
import { AskText } from "@/components/ask-text";
import { RichText } from "@/components/rich-text";
import { loadQuestion } from "@/content/load-question";
import type { FollowUp, Round } from "@/content/types";
import { Marked, Option, Result } from "@/lesson/option";
import { PanelView } from "@/lesson/panel-view";
import { focusNext, Foot, isTyping, MainButton, onControl, Screen } from "@/lesson/screen";
import { seen, showResult } from "@/lesson/seen";
import { finishRound, get, saveRound, useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";
import { answered, sound } from "@/sound/play";
import { useWarmMoment } from "@/streak/use-moment";
import { RoundBar } from "./bar";
import { End, type RoundLesson } from "./end";
import { fillOf, momentOf, stepAfter, stepBefore, strongOnes } from "./logic";

const NEW = { step: 0, picks: [], days: [] };

/** Each line of the text is its own paragraph, as in a lesson. */
const Lines = ({ text, className }: { text: string; className: string }) => <div className="flex flex-col gap-[0.6em]">{text.split("\n").map((line) => <p key={line} className={className}><RichText text={line} /></p>)}</div>;

/** The interview goes on. The saved step says what is on screen, so a closed tab loses nothing. */
export function Talk({ lesson, round }: { lesson: RoundLesson; round: Round }) {
  const saved = useSelect((p) => p.rounds[lesson.id]) ?? NEW;
  const { step, picks } = saved;
  const m = momentOf(round, saved);
  const page = useRef<HTMLElement>(null);
  const moved = useRef(false);
  useTitle(`Follow-up: ${lesson.title}`);
  useWarmMoment(m.at === round.length - 1);

  const go = (to: number) => { moved.current = true; saveRound(lesson.id, { step: to }); };
  const next = () => {
    if (m.stage === "told" && !seen()) return;
    sound(m.stage === "fact" ? "next" : m.at + 1 < round.length ? "part" : "finished");
    go(stepAfter(m));
  };
  const before = stepBefore(round, m);
  const back = before === null ? undefined : () => go(before);
  const pick = (option: number) => {
    // A second tab can be further than this one.
    const now = get().rounds[lesson.id]?.picks ?? [];
    if (now.length > m.at) return;
    const all = [...now, option];
    answered(option === round[m.at]!.ok);
    if (all.length === round.length) finishRound(lesson.id, all, strongOnes(round, all));
    else saveRound(lesson.id, { picks: all });
    moved.current = true;
  };

  // A new screen starts at its top. The option that had focus is gone after a reply, so the main button takes it.
  const settle = useEffectEvent(() => {
    if (!moved.current) return;
    if (m.stage === "told") { showResult(); focusNext(); }
    else document.getElementById(m.stage === "reply" && round[m.at]!.fact ? "replies" : "ask")?.focus({ preventScroll: true });
  });
  useEffect(() => {
    if (page.current) for (const el of [page.current, ...page.current.children]) el.scrollTop = 0;
    settle();
  }, [step, m.stage]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (m.stage === "end" || isTyping(e)) return;
    const n = Number(e.key);
    if ((e.key === "Backspace" || e.key === "ArrowLeft") && back && !(e.target as HTMLElement).closest("pre")) back();
    else if (m.stage === "reply" && n >= 1 && n <= round[m.at]!.options.length) pick(n - 1);
    else if (m.stage !== "reply" && e.key === "Enter" && !onControl(e)) next();
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const bar = <RoundBar title={lesson.title} at={m.at + 1} fill={fillOf(m)} />;
  if (m.stage === "end") return <Screen bar={bar}><End lesson={lesson} round={round} picks={picks} /></Screen>;

  // Without its own picture, a question stands alone, and the words to say come under the replies.
  const pictured = Boolean(round[m.at]!.fact?.panel);
  const now = round[m.at]!, chosen = m.stage === "told" ? picks[m.at]! : undefined;
  return (
    <Screen bar={bar} foot={
      <Foot onBack={back}>
        {m.stage === "reply" ? <MainButton disabled enter={false}>Choose a reply</MainButton>
          : <MainButton onClick={next}>{m.stage === "fact" ? "Continue" : m.at + 1 < round.length ? "Next question" : "See all three"}</MainButton>}
      </Foot>
    }>
      <main ref={page} className={cn("lesson-round", pictured ? "lesson-sides lesson-ask-first" : "lesson-page lesson-alone")}>
        <section aria-label={`Question ${m.at + 1} of ${round.length}`} className="lesson-text">
          <div key={m.at} className="flex animate-fade flex-col gap-5 short:gap-3">
            <Before lesson={lesson} round={round} at={m.at} picks={picks} />
            <div>
              <p className="type-label mb-1.5 flex items-center gap-2 text-muted-foreground"><MessageSquareIcon aria-hidden="true" className="size-[1.125rem]" />The interviewer asks</p>
              <h2 tabIndex={-1} id="ask" className="lesson-ask"><AskText text={now.ask} /></h2>
            </div>
            <div className="stack">
              {m.stage === "fact" ? <Lines text={now.fact!.say} className="type-now text-pretty" /> : null}
              {/* The replies and each explanation keep their room while they do not show, so the question above never moves. */}
              {pictured || m.stage === "reply" ? <Waiting waits={m.stage !== "reply"}>
                {now.fact ? <div className="mb-5 max-[899px]:hidden short:mb-3"><Lines text={now.fact.say} className="type-body text-pretty text-muted-foreground" /></div> : null}
                <ul id="replies" tabIndex={-1} aria-label="Three replies" className="flex flex-col gap-2.5 outline-none">
                  {now.options.map((o, i) => <li key={o.text}><Option n={i + 1} onClick={() => pick(i)}>{o.text}</Option></li>)}
                </ul>
              </Waiting> : null}
              {pictured && now.options.map((o, i) => <Waiting key={o.text} waits><Told now={now} chosen={i} /></Waiting>)}
              {/* It lies over the replies, so while it is empty it must let clicks through. */}
              <div aria-live="polite" className="empty:pointer-events-none">{chosen === undefined ? null : <><Told now={now} chosen={chosen} />{pictured ? null : <Strong text={now.strong} className="mt-6 animate-fade short:mt-4" />}</>}</div>
            </div>
          </div>
        </section>
        {pictured ? <Side key={m.at} now={now} told={chosen !== undefined} /> : null}
      </main>
    </Screen>
  );
}

/** Holds the place of something that shows later. A phone has no room to give away. */
const Waiting = ({ waits, className, children }: { waits: boolean; className?: string; children: ReactNode }) => (
  <div inert={waits} aria-hidden={waits || undefined} className={cn(className, waits ? "invisible max-[899px]:hidden" : "animate-fade")}>{children}</div>
);

/** What the interviewer goes on from. It says who spoke, and "You said" stands only over a reply that the reader chose. */
function Before({ lesson, round, at, picks }: { lesson: RoundLesson; round: Round; at: number; picks: number[] }) {
  const earlier = round[at - 1];
  const question = use(loadQuestion(lesson.question))!;
  const said = earlier ? earlier.options[earlier.ok]!.text : question.parts[question.followUp.from]!.text;
  return (
    <div className="border-l-[0.1875rem] border-control-border pl-4">
      <p className="type-label text-muted-foreground">{!earlier ? "Your answer so far" : picks[at - 1] === earlier.ok ? "You said" : "A strong reply"}</p>
      <p className="type-body font-medium text-pretty"><RichText text={said} words={false} /></p>
    </div>
  );
}

function Told({ now, chosen }: { now: FollowUp; chosen: number }) {
  const right = chosen === now.ok;
  return (
    <div className="flex animate-fade flex-col gap-4 short:gap-2.5">
      <Result right={right} />
      <Marked right={right} label="You chose" why={now.options[chosen]!.why}>{now.options[chosen]!.text}</Marked>
      {right ? null : <Marked right label="The strong reply" why={now.options[now.ok]!.why}>{now.options[now.ok]!.text}</Marked>}
    </div>
  );
}

const Strong = ({ text, className }: { text: string; className?: string }) => (
  <section aria-labelledby="strong" className={cn("rounded-[0.625rem] border border-control-border bg-card px-[1.2em] py-[1em]", className)}>
    <h3 id="strong" className="type-label mb-[0.4em] font-semibold text-muted-foreground">How to say it</h3>
    <p className="leading-relaxed text-pretty">{text}</p>
  </section>
);

/** The picture of the question, and then the words to say. */
const Side = ({ now, told }: { now: FollowUp; told: boolean }) => (
  <div className="lesson-picture lesson-middle lesson-talk">
    <div className="lesson-inner look-size flex animate-fade flex-col gap-[1.8em]">
      <aside aria-label="A closer look">
        <PanelView panel={now.fact!.panel!} answered={false} replay={0} still /><p className="sr-only">{now.fact!.pic}</p>
      </aside>
      <Waiting waits={!told}>
        <Strong text={now.strong} />
      </Waiting>
    </div>
  </div>
);
