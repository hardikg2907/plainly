import { answered, data, rightScore, wordsSent } from "@/lib/search";

const PAGE = "refund-policy";
export const BODY = data.pages.find((p) => p.id === PAGE)!.body;
export const TINY = data.sets.tiny.chunks.filter((c) => c.page === PAGE).map((c) => c.text);
export const SCORE = { tiny: answered("tiny"), section: answered("section"), page: answered("page") };
export const NORMAL_PAGES = data.pages.filter((p) => !p.id.startsWith("errors-")).length;
export const SENT = { section: wordsSent("section"), page: wordsSent("page") };
export const RIGHT_SCORE = { section: rightScore("section"), joined: rightScore("joined") };
