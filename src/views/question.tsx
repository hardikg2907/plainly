import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { loadQuestion } from "@/content/load-question";
import { lessonLine } from "@/content/outline";
import { Answer } from "@/interview/answer";

/** Loads the question before the first render. */
export const prepare = (id: string): Promise<unknown> => loadQuestion(id);

/** The address holds the id of the question. */
export default function Question({ id }: { id: string }) {
  const lesson = lessonLine(id);
  if (lesson) return <Answer key={id} lesson={lesson} />;
  return (
    <Page back={{ to: "/interview", name: "Interview" }} title="Question not found" intro="There is no interview question at this address.">
      <div><Button asChild><Link to="/interview">All interview questions</Link></Button></div>
    </Page>
  );
}
