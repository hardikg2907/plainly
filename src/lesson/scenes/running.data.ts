import data from "@/data/running.json";

// Only plain values: the build keeps them and leaves the file that they come from. The words and the pictures of `running` both read them.
const middle = (numbers: number[]) => {
  const s = [...numbers].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)]! + s[Math.ceil((s.length - 1) / 2)]!) / 2;
};
const span = (numbers: number[], digits = 0) => `${Math.min(...numbers).toFixed(digits)} to ${Math.max(...numbers).toFixed(digits)}`;

/** The times of the short and of the long prompt: the middle of five runs each. */
const timing = (target: number) => {
  const rows = data.ttft.filter((r) => r.target === target);
  return { tokens: rows[0]!.prompt_tokens, start: middle(rows.map((r) => r.ttft)), each: middle(rows.map((r) => r.ms_per_token)) };
};
export const short = timing(100), long = timing(4000);

/** One request of the long support prompt, by what changed since the request before. */
const reused = (name: string) => {
  const rows = data.cache.filter((r) => r.case === name);
  return { tokens: rows[0]!.prompt_tokens, kept: middle(rows.map((r) => r.cached)), read: middle(rows.map((r) => r.prompt_tokens - r.cached)), start: middle(rows.map((r) => r.ttft)) };
};
export const fresh = reused("new"), same = reused("same"), atEnd = reused("end"), atStart = reused("start");

// The hand example: a prompt of 1,000 tokens and an answer of 100.
export const PROMPT = 1000, ANSWER = 100;
export const without = ANSWER * PROMPT + (ANSWER * (ANSWER - 1)) / 2, withCache = PROMPT + ANSWER - 1;
// The fastest run of a series is the one that other programs disturbed least. The middle of the three series is shown.
export const speedUp = Math.round(middle(data.nocache.map((s) => {
  const fastest = (cache: boolean) => Math.min(...s.runs.filter((r) => r.prompt === PROMPT && r.cache === cache).map((r) => r.seconds));
  return fastest(false) / fastest(true);
})));
export const small = data.models["1.7b"], larger = data.models["8b"];
export const BYTES = 2, CHAT = 4000, RAM = 16e9, SPARE = 2e9, CARD = 24e9;
export const oneKey = small.head_size * BYTES;
export const oneLayer = 2 * oneKey * small.kv_heads;
export const oneToken = oneLayer * small.layers;
export const oneChat = oneToken * CHAT;
export const parameters = small.parameters * BYTES;
export const room = RAM - parameters - SPARE;
export const largerToken = 2 * larger.layers * larger.kv_heads * larger.head_size * BYTES;
export const largerRoom = CARD - larger.parameters * BYTES - SPARE;
// Rounded first, so that the reader gets the same difference by hand.
export const gpuBytes = Math.round(data.gpu_limit_bytes / 1e8) * 1e8;
export const gpuChats = Math.floor((gpuBytes - parameters) / oneChat);
export const log = data.kv_log.find((r) => r.cells === 4096 && r.kind === "f16")!;

export const formats = ["fp16", "q8_0", "q4_K_M"] as const;
const speed = (series: string, format: string) => middle(data.speed.filter((r) => r.series === series && r.format === format).map((r) => r.tokens_per_s));
const faster = (format: string) => ["s1", "s2"].map((s) => speed(s, format) / speed(s, "fp16"));
const prefill = (series: string, format: string) => middle(data.speed.filter((r) => r.series === series && r.format === format).map((r) => r.prefill_tokens_per_s));
export const FASTER = { q8_0: faster("q8_0"), q4_K_M: faster("q4_K_M") };
/** Prefill speed with 4 bits, where 16 bits is 1, in each series. */
export const PREFILL = ["s1", "s2"].map((s) => prefill(s, "q4_K_M") / prefill(s, "fp16"));
// A simple model of the time of one token: reading the file, and a rest that is the same for both files. In bytes of reading, the rest follows from the two measured speeds.
const slower = (FASTER.q4_K_M[0]! + FASTER.q4_K_M[1]!) / 2;
export const restBytes = (data.files.fp16.file_bytes - slower * data.files.q4_K_M.file_bytes) / (slower - 1);
export const sizeRatio = data.files.fp16.file_bytes / data.files.q4_K_M.file_bytes;
export const firstFile = data.files.q4_K_M.file_bytes;
export const right = formats.map((f) => data.answers[f].filter((r) => r.ok).length);
export const asked = data.answers.fp16.length;
const changed = (format: "q8_0" | "q4_K_M") => data.next[format].places - data.next[format].same_top_as_fp16;
export const CHANGED = { q8_0: changed("q8_0"), q4_K_M: changed("q4_K_M") };
/** How much of the file of the first test a long prompt adds to each token, as its KV cache. */
export const longCache = long.tokens * oneToken;
export const ceiling = Math.floor(data.bandwidth / firstFile), measured = Math.round(1000 / short.each / 10) * 10;
export const fileBytes = formats.map((f) => data.files[f].file_bytes);
export const bitsOfFile = data.files.q4_K_M.file_bytes * 8 / data.files.q4_K_M.parameters;
export const places = data.next.fp16.places, bandwidth = data.bandwidth;
/** Wait times of each new request of the long prompt. */
export const freshTimes = data.cache.filter((r) => r.case === "new").map((r) => r.ttft);

export const batches = ["s1", "s2", "s3"].map((series) => {
  const rows = (slots: number, chats: number) => data.batch.filter((r) => r.series === series && r.slots === slots && r.chats === chats);
  return {
    total: middle(rows(4, 4).map((r) => r.tokens_per_s)) / middle(rows(4, 1).map((r) => r.tokens_per_s)),
    each: middle(rows(4, 4).flatMap((r) => r.chat_tokens_per_s)) / middle(rows(4, 1).flatMap((r) => r.chat_tokens_per_s)),
    queue: middle(rows(1, 4).map((r) => Math.max(...r.first_s))),
    batch: middle(rows(4, 4).map((r) => Math.max(...r.first_s))),
    queueFirst: middle(rows(1, 4).map((r) => Math.min(...r.first_s))),
    batchFirst: middle(rows(4, 4).map((r) => Math.min(...r.first_s))),
  };
});
export const total = span(batches.map((b) => b.total), 1);

// Say these are the vectors of the small example, four numbers each. The weights are calculated from them, as in the lesson before.
export const TOKENS = ["prompt", "Your", "lamp", "will", "be"] as const;
export const KEYS = { prompt: [0, 2, 1, 1], Your: [0, 4, 0, 1], lamp: [2, 1, 1, 0], will: [1, 1, 1, 3], be: [0, 1, 1, 4] };
export const VALUES = { prompt: [0, 1, 3, 0], Your: [3, 0, 0, 2], lamp: [1, 4, 0, 2], will: [0, 2, 1, 4], be: [2, 0, 4, 1] };
export const QUERY = [2, 0, 1, 0];
/** Attention weights of “be”, in percent, in the order of the tokens. */
const powers = TOKENS.map((t) => Math.exp(KEYS[t].reduce((sum, k, i) => sum + k * QUERY[i]!, 0) / 2));
export const WEIGHTS = powers.map((x) => Math.round((100 * x) / powers.reduce((a, b) => a + b)));
/** The keys and values of “will” in three more heads. */
export const OTHER_HEADS = [[[0, 3, 1, 2], [4, 1, 0, 0]], [[1, 0, 4, 0], [0, 0, 2, 3]], [[3, 2, 0, 0], [1, 3, 3, 0]]];
// The file stores the token embedding table a second time, so the model has fewer parameters than the file has numbers. The sizes are those in the config of the model.
export const TABLE = 151_936 * 2048, UNIQUE = data.models["1.7b"].parameters - TABLE;
/** The context window that the makers of the model state, in tokens. */
export const CONTEXT = 32_768;
