import { Example } from "@/build/example";
import { Meter } from "@/build/meter";
import { useChecklist } from "@/build/progress";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { PROJECTS } from "@/content/projects";
import type { Project } from "@/content/types";

function Row({ project }: { project: Project }) {
  const { done, of, all } = useChecklist(project);
  return (
    <li className="grid items-start gap-x-14 gap-y-7 border-t py-10 min-[900px]:grid-cols-[2fr_3fr] min-[900px]:py-12">
      <div>
        <p className="text-[14px] text-muted-foreground">{project.size}, {project.time.toLowerCase()}</p>
        <h2 className="mt-1 font-serif text-[26px] leading-tight font-medium">
          <Link to={`/build/${project.id}`} className="underline-offset-4 hover:underline">{project.title}</Link>
        </h2>
        <p className="mt-3 mb-5 font-serif text-[18px] leading-relaxed"><RichText text={project.line} /></p>
        <Meter done={done} of={of} />
        <Button asChild variant={done > 0 && !all ? "default" : "outline"} className="mt-5">
          <Link to={`/build/${project.id}`} aria-label={`${done === 0 ? "See the project" : all ? "Look at it again" : "Continue"}: ${project.title}`}>{done === 0 ? "See the project" : all ? "Look at it again" : "Continue"}</Link>
        </Button>
      </div>
      <Example project={project} />
    </li>
  );
}

export default function Build() {
  return (
    <Page wide title="Build" intro="A take-home is a small project that a company asks you to build before an interview. Here are three, from small to large. Using AI tools is fine, if you can explain the result.">
      <ul className="-mb-10">{PROJECTS.map((p) => <Row key={p.id} project={p} />)}</ul>
    </Page>
  );
}
