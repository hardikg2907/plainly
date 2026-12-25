import model from "@/data/model.json";
import { data } from "@/lib/search";

const LOST = "lost-deliveries", SIZE = "parcel-size";
const body = (id: string) => data.pages.find((p) => p.id === id)!.body;

export const ASKED = data.questions[0]!.question;
export const BODY = { [LOST]: body(LOST), [SIZE]: body(SIZE) };
export const VECTOR = { first: model.vector.first.slice(0, 5), size: model.vector.size };
