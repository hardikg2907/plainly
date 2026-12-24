import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { LESSONS } from "@/content/lessons";
import { questionOf } from "@/content/questions";
import { BOX, NAMES } from "@/lesson/pipe-layout";
import "./welcome.css";

const FIRST = LESSONS[0]!;
/** One question each from the start, the middle and the end of the first chapter. */
const chapter = LESSONS.filter((l) => l.chapter === FIRST.chapter);
const SAMPLE = [...new Set([chapter[0]!, chapter[Math.floor(chapter.length / 2)]!, chapter.at(-1)!])].map((l) => questionOf(l.question));

const box = (x: number, y: number, w: number, name: string) => (
  <>
    <rect x={x - w / 2} y={y - BOX / 2} width={w} height={BOX} rx="10" strokeWidth="1.5" className="fill-card stroke-foreground" />
    <text x={x} y={y + 5} textAnchor="middle" fontSize="14.5" className="fill-foreground font-medium">{name}</text>
  </>
);

/** It plays once. Without motion it shows the end, which still tells the whole story. */
const PICTURE = (
  <figure className="mx-auto w-full max-w-md">
    <svg viewBox="0 0 340 196" role="img" aria-label="A question goes to a model, and the answer is wrong: 30 days. Then the help page joins, and the answer is right: 14 days." className="block w-full overflow-visible font-sans">
      <g fill="none" strokeWidth="1.5" className="stroke-foreground">
        <path d="M88 110H132M208 110H252" />
        <path d="M170 45V91" pathLength={1} className="hello-line" />
      </g>
      {box(46, 110, 84, NAMES.question)}
      {box(170, 110, 76, NAMES.model)}
      {box(294, 110, 84, NAMES.answer)}
      <g className="hello-page">
        {box(170, 26, 112, "Help page")}
        <text x="232" y="31" fontSize="13" className="fill-muted-foreground">14 days</text>
      </g>
      <circle cx="88" cy="110" r="6" className="hello-dot hello-first fill-foreground" />
      <circle cx="88" cy="110" r="6" className="hello-dot hello-second fill-foreground" />
      <g textAnchor="middle" fontSize="14" className="font-medium">
        <g className="hello-wrong">
          <text x="294" y="152" className="fill-bad">✕ 30 days</text>
          <path d="M262 147H326" strokeWidth="1.5" pathLength={1} className="hello-strike stroke-bad" />
        </g>
        <text x="294" y="178" className="hello-right fill-good">✓ 14 days</text>
      </g>
    </svg>
    <figcaption className="mt-2 text-center text-[14px] text-muted-foreground">“Can I return opened earbuds?” The shop is made up.</figcaption>
  </figure>
);

export function Welcome() {
  return (
    <Page wide title="Plainly" heading={<span className="block max-w-[16em] text-[34px] leading-[1.12] min-[900px]:text-[46px]">Get ready for AI engineering interviews, one question at a time.</span>}>
      <div className="-mt-3 grid items-center gap-10 min-[900px]:grid-cols-[1fr_1fr] min-[900px]:gap-14">
        <div className="flex flex-col gap-6">
          <div className="prose-teach text-muted-foreground">
            <p>Learn how AI features work, from zero and in plain words.</p>
            <p>You see each idea first, and then you answer one question about it.</p>
          </div>
          <div className="flex flex-col gap-3">
            <div><Button asChild className="min-h-12 px-7 text-[17px]"><Link to={`/lesson/${FIRST.id}`}>Start the first lesson</Link></Button></div>
            <p className="text-[14px] text-muted-foreground">About {FIRST.minutes} minutes. Free, with no account. Your progress stays in this browser.</p>
          </div>
        </div>
        {PICTURE}
      </div>
      <section aria-labelledby="able" className="border-t pt-6">
        <h2 id="able" className="mb-4 font-semibold">After the first chapter, you can answer questions like these</h2>
        <ul className="grid gap-5 min-[900px]:grid-cols-3 min-[900px]:gap-10">
          {SAMPLE.map((q) => <li key={q.id} className="font-serif text-[19px] leading-snug">{q.text}</li>)}
        </ul>
      </section>
    </Page>
  );
}
