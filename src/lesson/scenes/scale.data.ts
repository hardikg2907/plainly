import { afterOf, effortOf, scale as measured } from "@/lib/measured";
import { data } from "@/lib/search";

export const PIECES = data.sets.section.chunks.length;
export const scale = measured;
export const USUAL = effortOf(100);
export const AFTER = { ten: afterOf(10), hundred: afterOf(100) };
/** A made-up plan. Nobody measured its time: the exact search needs about ten times longer for ten times more pieces. */
export const ALL_PIECES = 10_000_000;
export const ALL_SECONDS = (measured.large.exactMs * ALL_PIECES) / measured.large.pieces / 1000;
