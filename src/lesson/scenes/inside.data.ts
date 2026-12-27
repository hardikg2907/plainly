import data from "@/data/inside.json";

// Only plain values: the build keeps them and leaves the file that they come from. The words and the pictures of `inside` both read them.
const { toy, real } = data;
export const BOX = toy.box, ROOM = toy.room, OWN = toy.vector, QUERY_ROW = toy.query_rows[0]!;
export const SENTENCES = toy.sentences, PLACED = toy.positions;
export const LIGHT_ID = real.light_id, LAYER = data.model.layer;
export const LAYERS = real.parameters.layers, HEADS = real.parameters.heads, SHARE = real.parameters.percent;
export const ONE_HEAD = [real.attention[0]!.one_head, real.attention[1]!.one_head];
export const MOST = real.attention[0]!.heads_with_most_on, MEAN = real.attention[0]!.mean_of_heads, HELLO = real.attention[2]!.mean_of_heads;
export const SAME_KIND = real.light.nearest_own_group, OF = real.light.of, CHANCE = real.light.shuffled.mean_nearest, SAME_FORM = real.light.same_frame_nearest, NEW_KIND = real.new.nearest_own_group;
export const MISS = real.light.misses[0]!;
export const SHORT = real.cost.rows[0]!, LONG = real.cost.rows[1]!;
export const GROWTH = (LONG.for_pairs + LONG.for_rest) / (SHORT.for_pairs + SHORT.for_rest);
export const MODEL = data.model.name.split("/")[1]!;
export const HIGHEST = 4;

// A drawn vector is a list of numbers, so that what the words say about it can be seen: it fits, it is added, it is near.
const add = (a: number[], b: number[]) => a.map((x, i) => Math.round((x + b[i]!) * 100) / 100);
/** The weights that “light” gives to the four tokens in the early pictures. “box” and “light” have those of the example by hand. */
export const BOX_WEIGHTS = [0.02, BOX.percent[0]! / 100, 0.07, BOX.percent[2]! / 100];
export const ROOM_WEIGHTS = [0.02, ROOM.percent[0]! / 100, ROOM.percent[1]! / 100, ROOM.percent[2]! / 100];
/** The vectors of “The”, “box”, “is” and “light” in the early pictures. The one of “box” makes their weighted average that of the example by hand. */
export const EARLY = [[0, 0, 1, 0], [0, 1].map((i) => (BOX.average[i]! - BOX_WEIGHTS[3]! * OWN[i]!) / BOX_WEIGHTS[1]!).concat(0, 0), [0, 0, 0, 2], OWN];

/** What the tables of the build give for “box”, “is” and “light”. */
export const QUERIES = [[0, 0, 2, 0], [0, 0, 0, 2], BOX.query];
/** Each row is the query of a token of “The box is light”, and each column a key. */
export const SCORES = [[0, 0, 0, 0], QUERIES[0]!, QUERIES[1]!, QUERIES[2]!].map((q) => [[0, 0, 0, 0], ...BOX.keys].map((k) => q.reduce((sum, x, i) => sum + x * k[i]!, 0) / 2));

/** The scores of “money” against the six tokens of the first message of the order test. */
const MONEY_SCORES = [0, 1, 0.5, 0, 0.5, 1];
const total = MONEY_SCORES.reduce((sum, s) => sum + Math.exp(s), 0);
export const MONEY_WEIGHTS = MONEY_SCORES.map((s) => Math.exp(s) / total);
/** “shop” after one layer of the build, in each message of the order test. */
export const SHOP = [[1.25, 2.25, 1.31, 0], [1.25, 2.25, -0.25, 0]];

/** Heads of one layer, what the last table makes of them, and the new vector. */
export const HEAD_RESULTS = [[2, 0, 1, 0], [0, 3, 0, 1], [1, 0, 0, 2], [0, 1, 2, 0]];
export const HEADS_JOINED = [1, 2, 0, 1];
export const HEADS_NEW = add(OWN, HEADS_JOINED);
/** What the feed-forward network makes of each vector, and each vector with it. */
export const FFN_IN = [EARLY[0]!, EARLY[1]!, EARLY[2]!, BOX.new];
export const FFN_OUT = [[1, 2, 0, 1], [0, 1, 2, 0], [2, 0, 1, 1], [0, 1, 2, 1]];
export const FFN_NEW = FFN_IN.map((v, i) => add(v, FFN_OUT[i]!));
/** One vector of the test, the average of all, what is left, and the nearest neighbour of what is left. */
export const AVERAGE_OF_ALL = [2, 2, 2, 1], LEFT = [1, 2, 0, 0], ONE_VECTOR = add(AVERAGE_OF_ALL, LEFT), NEAREST = [1, 1.8, 0, 0];
