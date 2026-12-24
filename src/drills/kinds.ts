import { type ComponentType, lazy } from "react";
import type { Drill } from "@/content/types";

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
const view = (k: Kind) => lazy(loads[k] as unknown as () => Promise<{ default: ComponentType<{ drill: Drill }> }>);
export const VIEWS = { bug: view("bug"), log: view("log"), numbers: view("numbers"), choose: view("choose"), talk: view("talk"), design: view("design"), code: view("code") };
export const preloadKind = (k: Kind) => void loads[k]().catch(() => {});
