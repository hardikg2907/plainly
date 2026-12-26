import { keep } from "@/lib/load";
import type { Check } from "./types";

const files = import.meta.glob<Check[]>("./checks/*.ts", { import: "cases" });
/** The nine cases of one lesson: three for its end, then two sets of three for return days. */
export const loadChecks = keep(async (id) => (await files[`./checks/${id}.ts`]?.()) ?? []);
