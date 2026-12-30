import { CircleCheckIcon } from "lucide-react";
import { Tabs } from "radix-ui";
import { type ReactNode, useId } from "react";
import { useAccount } from "@/account/state";
import { Example } from "@/build/example";
import { Pack, PACKS } from "@/build/pack";
import { Meter } from "@/build/meter";
import { useChecklist } from "@/build/progress";
import { ProjectLink } from "@/build/project-link";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { PractiseLinks } from "@/components/practise-links";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CHAPTER_LIST, HIDDEN_LESSONS, LESSON_LIST, PROJECT_LIST } from "@/content/outline";
import { PROJECTS, projectOf } from "@/content/projects";
import type { Project as ProjectData } from "@/content/types";
import { interviewPrompt } from "@/lib/ask";
import { LOGIN } from "@/lib/login";
import { plain } from "@/lib/markup";
import { saveFailed, toggleProject, useSelect } from "@/lib/store";

const BACK = { to: "/practice", name: "Practice" };
const READY = "ready-for";
const LESSONS = [...LESSON_LIST, ...HIDDEN_LESSONS];
const PLACE = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"];
const toQuestions = () => {
  const heading = document.getElementById(READY);
  heading?.scrollIntoView({ block: "start" });
  heading?.focus({ preventScroll: true });
};

function Part({ title, id, intro, children }: { title: string; id?: string; intro?: string; children: ReactNode }) {
  return (
    <section className="max-w-2xl">
      <h2 id={id} tabIndex={-1} className="scroll-mt-6 type-section">{title}</h2>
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
  const kind = LOGIN ? useAccount()?.kind : undefined;
  return (
    <Part title="Must have" intro={`Tick each one when it works. Your ticks are saved in ${kind === "saved" || kind === "saving" ? "your account" : "this browser"}.`}>
      <Meter done={done} of={of} />
      <ul className="mt-4 overflow-hidden rounded-[0.625rem] border">
        {project.must.map((m, i) => (
          <li key={m} className="border-t first:border-0">
            <label htmlFor={`${id}-${i}`} className="press flex gap-4 px-4 py-3.5 transition-colors hover:bg-muted">
              <Checkbox id={`${id}-${i}`} className="mt-0.5" checked={ticked[i]} onCheckedChange={() => toggleProject(project.id, i)} />
              <span className="text-[1.0625rem] leading-relaxed"><RichText text={m} words={false} /></span>
            </label>
          </li>
        ))}
      </ul>
      {saveFailed ? <p role="alert" className="mt-3 text-sm text-bad">Your browser did not save this tick.</p> : null}
      <div role="status">
        {all ? (
          <div className="mt-5 animate-fade rounded-[0.625rem] bg-good-soft px-5 py-5">
            <p className="flex items-center gap-2.5 type-section"><CircleCheckIcon aria-hidden="true" className="size-5 text-good" />You built it.</p>
            <p className="mt-1 mb-4 text-[1.0625rem] leading-relaxed">Every must-have is done, and this is real work that you can show. Now explain the choices that you made.</p>
            <Button onClick={toQuestions}>Explain what you built</Button>
          </div>
        ) : null}
      </div>
    </Part>
  );
}

const tab = "min-h-10 flex-1 rounded-[0.375rem] px-4 text-[0.9375rem] font-semibold text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-primary-soft data-[state=active]:text-primary-ink data-[state=active]:inset-ring data-[state=active]:inset-ring-ring";

function Ways({ project }: { project: ProjectData }) {
  return (
    <Part title="How to build it" intro="Both ways are good. Pick one, or mix them.">
      <Tabs.Root defaultValue="ai">
        <Tabs.List aria-label="How to build it" className="flex max-w-sm gap-1 rounded-lg border border-control-border p-1">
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

function KnowFirst({ chapter }: { chapter: string }) {
  const lessons = LESSONS.filter((l) => l.chapter === chapter);
  const next = useSelect((p) => LESSONS.find((l) => l.chapter === chapter && !p.lessons[l.id]?.done));
  return (
    <p className="max-w-[65ch] rounded-[0.625rem] border bg-panel px-4 py-3.5">
      {next
        ? <><b className="font-semibold">Know this first.</b> It uses the {lessons.length} lessons of the {PLACE[CHAPTER_LIST.findIndex((c) => c.id === chapter)]} chapter. You can read it now, and build it after them. <Link to={`/lesson/${next.id}`} className="underline underline-offset-4">Next for you: {next.title}</Link></>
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
      <Page back={BACK} title="Project not found" intro="There is no project at this address.">
        <p><Link to="/practice" className="underline underline-offset-4">See all projects</Link></p>
      </Page>
    );
  const pack = PACKS[project.id];
  const next = PROJECTS.slice(PROJECTS.indexOf(project) + 1).find((x) => PROJECT_LIST.some((l) => l.id === x.id));
  return (
    <Page wide back={BACK} title={project.title} intro={`${project.size}, ${project.time.toLowerCase()}`} className="[&>div:last-child]:mt-5 [&>div:last-child]:gap-11">
      <KnowFirst chapter={project.chapter} />
      <div className="grid items-start gap-x-14 gap-y-7 min-[900px]:grid-cols-[2fr_3fr]">
        <section>
          <h2 className="type-section">What you build</h2>
          {project.builds.map((b) => <p key={b} className="prose-teach mt-3"><RichText text={b} /></p>)}
        </section>
        <Example project={project} />
      </div>
      {pack ? <Pack data={pack} /> : null}
      <div className={pair}>
        <div className="flex flex-col gap-11">
          <Checklist project={project} />
          <ProjectLink key={project.id} project={project.id} />
        </div>
        <Part title="Go further" intro="Only when the must-haves work."><Lines items={project.more} /></Part>
      </div>
      <div className={pair}>
        <Ways project={project} />
        <Part title="What a reviewer looks at" intro="Check these before you share it."><Lines items={project.review} /></Part>
      </div>
      <Part title="Explain what you built" id={READY} intro="Answer out loud first. Then let a chat check your answer and ask one more question.">
        <ul>
          {project.talk.map((q) => (
            <li key={q} className="border-b py-5 first:border-t">
              <div role="group" aria-label={q}>
                <p className="mb-3 type-row">{q}</p>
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
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="type-row text-primary-ink underline underline-offset-4">{l.title}<span className="sr-only"> (new tab)</span></a>
                <p className="type-label text-muted-foreground">{l.type}, {l.length}, from {l.from}. {l.why}</p>
              </li>
            ))}
          </ul>
        </Part>
      ) : null}
      <nav aria-label="Projects" className="flex flex-wrap gap-3">
        {next ? <Button asChild variant="outline" className="max-w-full shrink"><Link to={`/build/${next.id}`}>Next: {next.title}</Link></Button> : null}
        <Button asChild variant={next ? "ghost" : "outline"}><Link to="/practice">All projects</Link></Button>
      </nav>
    </Page>
  );
}
