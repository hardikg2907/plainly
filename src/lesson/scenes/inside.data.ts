import data from "@/data/inside.json";

// Only plain values: the build keeps them and leaves the file that they come from. The words and the pictures of `inside` both read them.
const { toy, real } = data;
export const BOX = toy.box, ROOM = toy.room, OWN = toy.vector, QUERY_ROW = toy.query_rows[0]!;
export const SENTENCES = toy.sentences, PLACED = toy.positions;
export const LIGHT_ID = real.light_id, LAYER = data.model.layer;
export const LAYERS = real.parameters.layers, HEADS = real.parameters.heads, SHARE = real.parameters.percent;
export const ONE_HEAD = [real.attention[0]!.one_head, real.attention[1]!.one_head];
export const MOST = real.attention[0]!.heads_with_most_on, MEAN = real.attention[0]!.mean_of_heads, HELLO = real.attention[2]!.mean_of_heads;
export const SAME_KIND = real.light.nearest_own_group, OF = real.light.of, CHANCE = Math.floor(real.light.shuffled.mean_nearest), SAME_FORM = real.light.same_frame_nearest, NEW_KIND = real.new.nearest_own_group;
export const MISS = real.light.misses[0]!;
export const SHORT = real.cost.rows[0]!, LONG = real.cost.rows[1]!;
export const GROWTH = (LONG.for_pairs + LONG.for_rest) / (SHORT.for_pairs + SHORT.for_rest);
