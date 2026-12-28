import { type ComponentType, Suspense, use, useEffect, useLayoutEffect, useState, ViewTransition } from "react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Link } from "@/components/link";
import { loadSearch, SearchDialog } from "@/components/search-dialog";
import { ThemeColor } from "@/components/theme-button";
import { Button } from "@/components/ui/button";
import { Frame } from "@/frame/frame";
import { Panels } from "@/frame/panels";
import { Waiting } from "@/frame/waiting";
import { startAt, usePath } from "@/lib/router";
import { whenIdle } from "@/lib/idle";
import { useTitle } from "@/lib/title";
import { match, open, type Route } from "@/routes";

let lastPath: string | null = null;
/** Without a type it is the first page of the visit, and that one just appears. */
const ARRIVE = { "step-in": "deeper", "step-out": "back", page: "turn", default: "none" };

/** Sits after the view inside Suspense, so it runs only when the new page is on screen. */
function Arrive({ path }: { path: string }) {
  // Before the browser takes its picture of the new page, or the page would jump during the transition.
  useLayoutEffect(() => {
    if (lastPath !== null && lastPath !== path) {
      window.scrollTo(0, startAt());
      document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    }
    lastPath = path;
  }, [path]);
  // The pages behind the main links of this page, then the search box, so the next click seldom waits.
  useEffect(() => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="/"]')].slice(0, 3);
    const undo = [...links.map((a) => whenIdle(() => open(a.pathname))), whenIdle(loadSearch)];
    return () => undo.forEach((f) => f());
  }, [path]);
  return null;
}

/** Tooltips and messages. No page needs them to start, so they arrive after it. */
function Late({ bare }: { bare?: boolean }) {
  const [Parts, setParts] = useState<ComponentType<{ bare?: boolean }> | null>(null);
  useEffect(() => whenIdle(() => import("@/components/late").then((m) => setParts(() => m.default)), true), []);
  return Parts ? <Parts bare={bare} /> : null;
}

function NotFound() {
  useTitle("Page not found");
  return (
    <main className="grid min-h-[calc(100dvh-3.5rem)] place-content-center px-5 py-10">
      <h1 tabIndex={-1} className="type-page">Page not found</h1>
      <p className="mt-3 max-w-xl text-[1.0625rem] text-muted-foreground">There is no page at this address. The link may be old, or a letter may be wrong.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild><Link to="/course">Go to the course</Link></Button>
        <Button asChild variant="outline"><Link to="/words">Look up a word</Link></Button>
      </div>
    </main>
  );
}

function Found({ route, id }: { route: Route; id: string }) {
  const View = use(route.load(id));
  return <View id={id} />;
}

export function App({ first }: { first?: string }) {
  const { shown: path, wanted } = usePath(first);
  const found = match(path);
  const bare = found?.route.bare, front = found?.route.front;
  // The menu marks the new page at the click. A lesson has no place in the menu, so the old mark stays until it is there.
  const marked = match(wanted)?.route.bare ? path : wanted;
  return (
    <>
      <ThemeColor />
      <Waiting busy={wanted !== path} />
      <Late bare={bare} />
      <SearchDialog />
      <Panels path={path} />
      {bare ? null : (
        <>
          {/* A button, because a link to #main would add an entry to the history. */}
          <button type="button" className="sr-only rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50" onClick={() => document.querySelector<HTMLElement>("h1")?.focus()}>
            Skip to content
          </button>
        </>
      )}
      <div className={bare || front ? undefined : "min-[900px]:grid min-[900px]:grid-cols-[auto_minmax(0,1fr)]"}>
      {bare ? null : <Frame path={path} marked={marked} front={front} />}
      <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
        <ViewTransition key={path} default="none" enter={ARRIVE} exit={ARRIVE}>
          <div>
            <ErrorBoundary>
              {found ? <Found route={found.route} id={found.id} /> : <NotFound />}
              <Arrive path={path} />
            </ErrorBoundary>
          </div>
        </ViewTransition>
      </Suspense>
      </div>
    </>
  );
}
