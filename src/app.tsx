import { type ComponentType, Suspense, useEffect, useLayoutEffect, useState, ViewTransition } from "react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { loadSearch, SearchDialog } from "@/components/search-dialog";
import { ThemeColor } from "@/components/theme-button";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { usePath } from "@/lib/router";
import { whenIdle } from "@/lib/idle";
import { match, preload } from "@/routes";

let lastPath: string | null = null;
/** Without a type it is the first page of the visit, and that one just appears. */
const ARRIVE = { "step-in": "deeper", "step-out": "back", page: "turn", default: "none" };

/** Sits after the view inside Suspense, so it runs only when the new page is on screen. */
function Arrive({ path }: { path: string }) {
  // Before the browser takes its picture of the new page, or the page would jump during the transition.
  useLayoutEffect(() => {
    if (lastPath !== null && lastPath !== path) {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    }
    lastPath = path;
  }, [path]);
  // The pages behind the main links of this page, then the search box, so the next click never waits.
  useEffect(() => whenIdle(() => {
    for (const a of [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="#/"]')].slice(0, 3)) preload(a.hash.slice(1));
    loadSearch().catch(() => {});
  }), [path]);
  return null;
}

/** Tooltips need a layout library, so they arrive after the page. */
function LateTips() {
  const [Tips, setTips] = useState<ComponentType | null>(null);
  useEffect(() => whenIdle(() => { import("@/components/tips").then((m) => setTips(() => m.default)).catch(() => {}); }), []);
  return Tips ? <Tips /> : null;
}

function NotFound() {
  return (
    <Page title="Page not found" intro="There is no page at this address. The link may be old, or a letter may be wrong.">
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link to="/">Go to Today</Link></Button>
        <Button asChild variant="outline"><Link to="/words">Look up a word</Link></Button>
      </div>
    </Page>
  );
}

export function App() {
  const path = usePath();
  const found = match(path);
  return (
    <>
      <ThemeColor />
      <LateTips />
      {found?.route.bare ? <SearchDialog button={false} /> : (
        <>
          {/* A button, because a link to #main would change the route. */}
          <button type="button" className="sr-only rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50" onClick={() => document.querySelector<HTMLElement>("h1")?.focus()}>
            Skip to content
          </button>
          <TopBar path={path} />
        </>
      )}
      <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
        <ViewTransition key={path} default="none" enter={ARRIVE} exit={ARRIVE}>
          <div>
            <ErrorBoundary>
              {found ? <found.route.View id={found.id} /> : <NotFound />}
              <Arrive path={path} />
            </ErrorBoundary>
          </div>
        </ViewTransition>
      </Suspense>
    </>
  );
}
