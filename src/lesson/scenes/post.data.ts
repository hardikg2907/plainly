import data from "../../data/post.json";

const { quotes, rows, totals } = data;
const answers = totals.answers;

export const Q = quotes;
export const SHOTS = rows.shots;
export const BARE = answers["base-bare"];
export const BARE_SAMPLED = answers["base-bare-sample"].empty;
export const CHAT_ENDS = answers["base-chat"].ends;
export const CHAT_MARKS = answers["base-chat"].next_mark;
export const SFT_ENDS = answers["sft-chat"].ends;
export const OF = answers["base-chat"].of;
export const BY_LIMIT = answers["instruct-chat"].of - answers["instruct-chat"].ends;
export const LIMIT = totals.limit;
export const NO_TEMPLATE = answers["instruct-bare"].empty;
export const NO_TEMPLATE_SAMPLED = answers["instruct-bare-sample"].empty;
export const FACTS = totals.facts;
export const SHOT_NEXT = answers["base-shots"].next_question;
export const TRIES = totals.tries;
export const LOST = totals.second.instruct;
export const LOST_SFT = totals.second.sft;
export const OTHER = totals.second["qwen3:1.7b"];
