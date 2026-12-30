import { RichText } from "@/components/rich-text";
import { splitAsk } from "@/lib/markup";

/** The content of a question heading. The situation is quiet text, and the question itself stands out. */
export function AskText({ text }: { text: string }) {
  const [situation, question] = splitAsk(text);
  if (!situation) return <RichText text={question} />;
  return <><span className="ask-situation"><RichText text={situation} /></span>{" "}<span className="block"><RichText text={question} /></span></>;
}
