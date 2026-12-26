import vectors from "../../../public/data/vectors.json";
import model from "@/data/model.json";
import { data } from "@/lib/search";

const LOST = "lost-deliveries", SIZE = "parcel-size";
const body = (id: string) => data.pages.find((p) => p.id === id)!.body;

export const ASKED = data.questions[0]!.question;
export const BODY = { [LOST]: body(LOST), [SIZE]: body(SIZE) };
export const VECTOR = { first: model.vector.first.slice(0, 5), size: model.vector.size };
/** Three pages with the first heading of their text and the start of their saved vector. */
export const ROWS = [LOST, "refund-policy", "cancel-order"].map((id) => {
  const page = data.pages.find((p) => p.id === id)!;
  return { name: page.title, text: /^## (.*)$/m.exec(page.body)![1]!, numbers: (vectors.pages as Record<string, number[]>)[page.title]!.slice(0, 3) };
});
