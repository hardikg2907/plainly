import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { lessonOf } from "@/content/lessons";
import { Player } from "@/lesson/player";

export default function LessonView({ id }: { id: string }) {
  const lesson = lessonOf(id);
  if (lesson) return <Player key={id} lesson={lesson} />;
  return (
    <Page title="Lesson not found" intro="There is no lesson at this address.">
      <p><Link to="/" className="underline underline-offset-4">Go to Today</Link></p>
    </Page>
  );
}
