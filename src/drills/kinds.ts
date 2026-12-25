import type { ComponentType } from "react";
import type { Drill } from "@/content/types";
import { keep } from "@/lib/load";

export type Kind = Drill["kind"];
export type OfKind<K extends Kind> = Extract<Drill, { kind: K }>;

const loads: Record<Kind, () => Promise<{ default: ComponentType<{ drill: never }> }>> = {
  bug: () => import("./lines"),
  log: () => import("./lines"),
  numbers: () => import("./numbers"),
  choose: () => import("./choose"),
  talk: () => import("./talk"),
  design: () => import("./design"),
  code: () => import("./code"),
};
export const loadKind = keep((k) => loads[k as Kind]().then((m) => m.default as unknown as ComponentType<{ drill: Drill }>)) as (k: Kind) => Promise<ComponentType<{ drill: Drill }>>;
export const preloadKind = (k: Kind) => void loadKind(k).catch(() => {});
