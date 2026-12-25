import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { LESSON_LIST as LESSONS } from "@/content/outline";
import { Answer } from "@/interview/answer";

/** The address holds the id of the question. */
export default function Question({ id }: { id: string }) {
  const lesson = LESSONS.find((l) => l.question === id);
  if (lesson) return <Answer key={id} lesson={lesson} />;
  return (
    <Page back={{ to: "/interview", name: "Interview" }} title="Question not found" intro="There is no interview question at this address.">
      <div><Button asChild><Link to="/interview">All interview questions</Link></Button></div>
    </Page>
  );
}
