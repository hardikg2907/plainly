import { type ComponentType, lazy, type LazyExoticComponent } from "react";

type View = ComponentType<{ id: string }>;
export interface Route {
  path: string;
  load: () => Promise<{ default: View }>;
  View: LazyExoticComponent<View>;
  /** No side menu, so nothing distracts from a lesson. */
  bare?: boolean;
}

// Views without an id ignore the prop, so one component type covers every route.
const route = (path: string, load: () => Promise<{ default: ComponentType<{ id: string }> | ComponentType }>, bare?: boolean): Route => {
  const typed = load as Route["load"];
  return { path, load: typed, View: lazy(typed), bare };
};

// The starting questions are gone. Both old forms of the address are replaced before the first render, so Back still works.
if (typeof location !== "undefined") {
  if (/^\/start\/?$/.test(location.pathname)) history.replaceState(null, "", "/");
  else if (/^#\/start\/?$/.test(location.hash)) history.replaceState(null, "", "#/");
}

export const ROUTES: Route[] = [
  route("/", () => import("./views/home")),
  route("/start", () => import("./views/old-start")),
  route("/lesson/:id", () => import("./views/lesson"), true),
  route("/follow/:id", () => import("./views/follow"), true),
  route("/check", () => import("./views/check")),
  route("/chapter/:id", () => import("./views/home")),
  route("/progress", () => import("./views/progress")),
  route("/readiness", () => import("./views/progress")),
  route("/practice", () => import("./views/practice")),
  route("/drills", () => import("./views/practice")),
  route("/drills/:id", () => import("./views/drill")),
  route("/build", () => import("./views/practice")),
  route("/build/:id", () => import("./views/project")),
  route("/words", () => import("./views/words")),
  route("/words/:id", () => import("./views/words")),
];

export function match(path: string): { route: Route; id: string } | null {
  for (const r of ROUTES) {
    const found = new RegExp(`^${r.path.replace(":id", "([a-z0-9-]+)")}/?$`).exec(path);
    if (found) return { route: r, id: found[1] ?? "" };
  }
  return null;
}
export const preload = (path: string) => void match(path)?.route.load().catch(() => {});
