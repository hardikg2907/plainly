import type { ReactNode } from "react";
import { keep } from "@/lib/load";
import type { Move } from "./move";

// The query makes a second copy of each file. Without it, this import would load the chunk with all drawings.
const files = import.meta.glob<ReactNode>("./figures/*.tsx", { query: "?own", import: "large" });
/** The large drawing of one lesson. */
export const loadFigure = keep(async (lesson) => files[`./figures/${lesson}.tsx`]?.());

const moves = import.meta.glob<Move[] | undefined>("./figures/*.tsx", { query: "?own", import: "moves" });
/** The movement of that drawing. */
export const loadMoves = async (lesson: string) => (await moves[`./figures/${lesson}.tsx`]?.()) ?? [];
