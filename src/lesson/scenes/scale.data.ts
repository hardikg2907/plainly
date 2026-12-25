import { afterOf, effortOf, scale as measured } from "@/lib/measured";
import { data } from "@/lib/search";

export const PIECES = data.sets.section.chunks.length;
export const scale = measured;
export const USUAL = effortOf(100);
export const AFTER = { ten: afterOf(10), hundred: afterOf(100) };
