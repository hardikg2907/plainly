import { type Method, recall } from "@/lib/search";

const METHODS: Method[] = ["meaning", "keyword", "sum", "position", "router"];
export const RECALL = Object.fromEntries(METHODS.map((m) => [m, { plain: recall(m, "plain"), code: recall(m, "code"), all: recall(m) }])) as Record<Method, Record<"plain" | "code" | "all", { hits: number; n: number }>>;
