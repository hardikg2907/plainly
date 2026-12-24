import { CheckIcon } from "lucide-react";
import { Tabs } from "radix-ui";
import { type ReactNode, useId } from "react";
import { Example } from "@/build/example";
import { Pack, PACK_FOR } from "@/build/pack";
import { Meter } from "@/build/meter";
import { useChecklist } from "@/build/progress";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { PractiseLinks } from "@/components/practise-links";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { LESSONS } from "@/content/lessons";
import { PROJECTS, projectOf } from "@/content/projects";
import type { Project as ProjectData } from "@/content/types";
import { interviewPrompt } from "@/lib/ask";
import { plain } from "@/lib/markup";
import { saveFailed, toggleProject, useSelect } from "@/lib/store";

const READY = "ready-for";
const CHAPTER = LESSONS.filter((l) => l.chapter === LESSONS[0]!.chapter);
const toQuestions = () => {
  const heading = document.getElementById(READY);
  heading?.scrollIntoView({ block: "start" });
  heading?.focus({ preventScroll: true });
};

function Part({ title, id, intro, children }: { title: string; id?: string; intro?: string; children: ReactNode }) {
  return (
    <section className="max-w-2xl">
      <h2 id={id} tabIndex={-1} className="scroll-mt-6 font-serif text-[24px] leading-tight font-medium">{title}</h2>
      {intro ? <p className="mt-1 text-muted-foreground">{intro}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Lines({ items }: { items: string[] }) {
  return (
    <ul className="prose-teach flex list-disc flex-col gap-2 pl-5 marker:text-muted-foreground">
      {items.map((i) => <li key={i} className="pl-1"><RichText text={i} /></li>)}
    </ul>
  );
}

function Checklist({ project }: { project: ProjectData }) {
  const { ticked, done, of, all } = useChecklist(project);
  const id = useId();
  return (
    <Part title="Must have" intro="Tick each one when it works. Your ticks are saved in this browser.">
      <Meter done={done} of={of} />
      <ul className="mt-4">
        {project.must.map((m, i) => (
          <li key={m} className="border-b first:border-t">
            <label htmlFor={`${id}-${i}`} className="flex gap-4 py-3.5">
              <Checkbox id={`${id}-${i}`} className="mt-[7px]" checked={ticked[i]} onCheckedChange={() => toggleProject(project.id, i)} />
              <span className="font-serif text-[19px] leading-relaxed"><RichText text={m} words={false} /></span>
            </label>
          </li>
        ))}
      </ul>
      {saveFailed ? <p role="alert" className="mt-3 text-[14px] text-bad">Your browser did not save this tick.</p> : null}
      <div role="status">
        {all ? (
          <div className="mt-5 animate-fade rounded-[10px] bg-good-soft px-5 py-5">
            <p className="flex items-center gap-2.5 font-serif text-[21px] font-medium"><CheckIcon aria-hidden="true" className="size-5 text-good" />You built it.</p>
            <p className="mt-1 mb-4 font-serif text-[18px] leading-relaxed">Every must-have is done, and this is real work that you can show. Now practise how you talk about it.</p>
            <Button onClick={toQuestions}>Questions to be ready for</Button>
          </div>
        ) : null}
      </div>
    </Part>
  );
}

const tab = "min-h-11 flex-1 rounded-full px-4 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground";

function Ways({ project }: { project: ProjectData }) {
  return (
    <Part title="How to build it" intro="Both ways are good. Pick one, or mix them.">
      <Tabs.Root defaultValue="ai">
        <Tabs.List aria-label="How to build it" className="flex max-w-sm rounded-full border-[1.5px] border-foreground p-1">
          <Tabs.Trigger value="ai" className={tab}>With AI tools</Tabs.Trigger>
          <Tabs.Trigger value="hand" className={tab}>By hand</Tabs.Trigger>
        </Tabs.List>
        {/* Both stay in one grid cell, so the page does not jump when the reader changes the tab. */}
        <div className="mt-5 grid">
          <Tabs.Content forceMount value="ai" className="[grid-area:1/1] data-[state=inactive]:invisible"><Lines items={project.withAI} /></Tabs.Content>
          <Tabs.Content forceMount value="hand" className="[grid-area:1/1] data-[state=inactive]:invisible"><Lines items={project.byHand} /></Tabs.Content>
        </div>
      </Tabs.Root>
    </Part>
  );
}

function KnowFirst() {
  // The take-homes build on the first chapter, so that is what the reader needs.
  const next = useSelect((p) => CHAPTER.find((l) => !p.lessons[l.id]?.done));
  return (
    <p className="-mb-6 max-w-[65ch] border-l-[3px] pl-4">
      {next
        ? <><b className="font-semibold">Know this first.</b> It uses the {CHAPTER.length} lessons of the first chapter. You can read it now, and build it after them. <Link to={`/lesson/${next.id}`} className="underline underline-offset-4">Next for you: {next.title}</Link></>
        : <><b className="font-semibold">You are ready for this.</b> You have done all the lessons that it uses.</>}
    </p>
  );
}

const pair = "grid items-start gap-x-14 gap-y-14 min-[900px]:grid-cols-[3fr_2fr]";

const promptFor = (project: ProjectData, question: string) =>
  `I built a take-home project called "${project.title}". This was the task: ${project.builds.map(plain).join(" ")}\n\n${interviewPrompt(question, "")}`;

export default function Project({ id }: { id: string }) {
  const project = projectOf(id);
  if (!project)
    return (
      <Page title="Project not found" intro="There is no take-home at this address.">
        <p><Link to="/build" className="underline underline-offset-4">See the three take-homes</Link></p>
      </Page>
    );
  const next = PROJECTS[PROJECTS.indexOf(project) + 1];
  return (
    <Page wide title={project.title} intro={`${project.size}, ${project.time.toLowerCase()}`} className="[&>div:last-child]:gap-14">
      <KnowFirst />
      <div className="grid items-start gap-x-14 gap-y-7 min-[900px]:grid-cols-[2fr_3fr]">
        <section>
          <h2 className="font-serif text-[24px] leading-tight font-medium">What you build</h2>
          {project.builds.map((b) => <p key={b} className="prose-teach mt-3"><RichText text={b} /></p>)}
        </section>
        <Example project={project} />
      </div>
      {PACK_FOR.has(project.id) ? <Pack /> : null}
      <div className={pair}>
        <Checklist project={project} />
        <Part title="Go further" intro="Only when the must-haves work."><Lines items={project.more} /></Part>
      </div>
      <div className={pair}>
        <Ways project={project} />
        <Part title="What a reviewer looks at" intro="Check these before you share it."><Lines items={project.review} /></Part>
      </div>
      <Part title="Questions to be ready for" id={READY} intro="Answer out loud first. Then practise in a chat that plays the interviewer.">
        <ul>
          {project.talk.map((q) => (
            <li key={q} className="border-b py-5 first:border-t">
              <div role="group" aria-label={q}>
                <p className="mb-3 font-serif text-[21px] leading-snug">{q}</p>
                <PractiseLinks prompt={promptFor(project, q)} />
              </div>
            </li>
          ))}
        </ul>
      </Part>
      {project.links.length ? (
        <Part title="Go deeper">
          <ul className="flex flex-col gap-3">
            {project.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-serif text-[19px] underline underline-offset-4">{l.title}<span className="sr-only"> (new tab)</span></a>
                <p className="text-[14px] text-muted-foreground">{l.type}, {l.length}, from {l.from}. {l.why}</p>
              </li>
            ))}
          </ul>
        </Part>
      ) : null}
      <nav aria-label="Take-homes" className="flex flex-wrap gap-3">
        {next ? <Button asChild variant="outline"><Link to={`/build/${next.id}`}>Next: {next.title}</Link></Button> : null}
        <Button asChild variant={next ? "ghost" : "outline"}><Link to="/build">All take-homes</Link></Button>
      </nav>
    </Page>
  );
}
