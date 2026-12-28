import { useState } from "react";

const STEPS = [
  { id: "see", name: "See the idea", text: "A picture changes one step at a time, and a few words say what happens.", alt: "A thought on the left, and on the right two columns of a page in the order in which a program reads them." },
  { id: "answer", name: "Answer a question", text: "One question checks the idea on a new case. A wrong answer tells you why.", alt: "A question with its possible answers." },
  { id: "hand", name: "Work it out by hand", text: "You calculate one small example yourself, so the formula is no surprise.", alt: "A small calculation with a field for the result." },
  { id: "build", name: "Build a small part", text: "You fill the gaps in real Python, and it runs in your browser.", alt: "Python code with a gap to fill." },
];

/** What a lesson is, on four of its own screens. */
export function Steps() {
  const [now, setNow] = useState("see");
  return (
    <div className="mt-10 grid items-start gap-x-16 gap-y-8 min-[900px]:grid-cols-[21rem_minmax(0,1fr)]">
      <div>
        {STEPS.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === now} onClick={() => setNow(s.id)} className="lesson-step">
            <b>{s.name}</b><span><span>{s.text}</span></span>
          </button>
        ))}
      </div>
      <div className="relative aspect-[1440/790] overflow-hidden rounded-xl border bg-white">
        {STEPS.map((s) => <img key={s.id} src={`/home/${s.id}.webp`} alt={s.id === now ? s.alt : ""} aria-hidden={s.id !== now} width="1440" height="790" loading="lazy" decoding="async" className="absolute inset-0 size-full transition-opacity duration-200" style={{ opacity: s.id === now ? 1 : 0 }} />)}
      </div>
    </div>
  );
}
