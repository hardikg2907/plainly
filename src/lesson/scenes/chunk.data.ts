import cuts from "../../data/chunk-cuts.json";
import { answered, data, rightScore, wordsSent } from "@/lib/search";

const PAGE = "refund-policy";
export const BODY = data.pages.find((p) => p.id === PAGE)!.body;
export const TINY = data.sets.tiny.chunks.filter((c) => c.page === PAGE).map((c) => c.text);
export const SCORE = { tiny: answered("tiny"), longer: { hits: cuts.cuts.find((c) => c.cut === "48 words" && !c.title)!.found, n: cuts.questions }, section: answered("section"), page: answered("page") };
export const SENT = { section: wordsSent("section"), page: wordsSent("page") };
export const RIGHT_SCORE = { section: rightScore("section"), joined: rightScore("joined") };
