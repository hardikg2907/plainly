import type { ReactNode } from "react";
import { keep } from "@/lib/load";

// The query makes a second copy of each file. Without it, this import would load the chunk with all drawings.
const files = import.meta.glob<ReactNode>("./figures/*.tsx", { query: "?own", import: "large" });
/** The large drawing of one lesson. */
export const loadFigure = keep(async (lesson) => files[`./figures/${lesson}.tsx`]?.());
