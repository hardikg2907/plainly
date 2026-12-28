import type { ComponentType } from "react";
import type { Drill } from "@/content/types";
import { keep } from "@/lib/load";

export type Kind = Drill["kind"];
/** A `choose` drill with jobs has a view of its own. */
type View = Kind | "jobs";
export const viewOf = (d: Drill): View => (d.kind === "choose" && d.jobs ? "jobs" : d.kind);
export type OfKind<K extends Kind> = Extract<Drill, { kind: K }>;

const loads: Record<View, () => Promise<{ default: ComponentType<{ drill: never }> }>> = {
  bug: () => import("./lines"),
  log: () => import("./lines"),
  numbers: () => import("./numbers"),
  choose: () => import("./choose"),
  jobs: () => import("./jobs"),
  talk: () => import("./talk"),
  design: () => import("./design"),
};
export const loadKind = keep((v) => loads[v as View]().then((m) => m.default as unknown as ComponentType<{ drill: Drill }>)) as (v: View) => Promise<ComponentType<{ drill: Drill }>>;
export const preloadKind = (v: View) => void loadKind(v).catch(() => {});
