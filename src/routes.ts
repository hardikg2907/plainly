import type { ComponentType } from "react";
import { keep } from "@/lib/load";
import { LOGIN } from "@/lib/login";

type View = ComponentType<{ id: string }>;
/** Views without an id ignore the prop. `prepare` loads what the page needs for its first render, so it never shows half of itself. */
interface Module { default: View | ComponentType; prepare?: (id: string) => Promise<unknown> }
export interface Route {
  path: string;
  load: (id: string) => Promise<View>;
  /** No side menu, so nothing distracts from a lesson. */
  bare?: boolean;
  /** The first page has its own menu on a wide screen, and the top bar of the site on a narrow one. */
  front?: boolean;
}

const route = (path: string, load: () => Promise<Module>, bare?: boolean): Route => ({
  path, bare,
  load: keep(async (id) => {
    const view = await load();
    await view.prepare?.(id);
    return view.default as View;
  }),
});

export const ROUTES: Route[] = [
  { ...route("/", () => import("./views/home")), front: true },
  route("/course", () => import("./views/course")),
  route("/lesson/:id", () => import("./views/lesson"), true),
  route("/follow/:id", () => import("./views/follow"), true),
  route("/check", () => import("./views/check")),
  route("/chapter/:id", () => import("./views/course")),
  route("/progress", () => import("./views/progress")),
  route("/readiness", () => import("./views/progress")),
  route("/practice", () => import("./views/practice")),
  route("/drills", () => import("./views/practice")),
  route("/drills/:id", () => import("./views/drill")),
  route("/build", () => import("./views/practice")),
  route("/build/:id", () => import("./views/project")),
  route("/interview", () => import("./views/interview")),
  route("/interview/:id", () => import("./views/question"), true),
  route("/words", () => import("./views/words")),
  route("/words/:id", () => import("./views/words")),
  // Without a login these pages do not exist.
  ...(LOGIN ? [
    route("/privacy", () => import("./views/privacy")),
    route("/terms", () => import("./views/terms")),
    route("/signed-in", () => import("./views/signed-in"), true),
  ] : []),
];

export function match(path: string): { route: Route; id: string } | null {
  for (const r of ROUTES) {
    const found = new RegExp(`^${r.path.replace(":id", "([a-z0-9-]+)")}/?$`).exec(path);
    if (found) return { route: r, id: found[1] ?? "" };
  }
  return null;
}
/** Loads the whole page. An unknown address needs nothing. */
export const open = async (path: string) => { const found = match(path); await found?.route.load(found.id); };
export const preload = (path: string) => void open(path).catch(() => {});
