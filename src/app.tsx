import { Suspense, useEffect } from "react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { SearchDialog } from "@/components/search-dialog";
import { ThemeColor } from "@/components/theme-button";
import { TopBar } from "@/components/top-bar";
import { usePath } from "@/lib/router";
import { match } from "@/routes";

let lastPath: string | null = null;

/** Sits after the view inside Suspense, so it runs only when the new page is on screen. */
function Arrive({ path }: { path: string }) {
  useEffect(() => {
    if (lastPath !== null && lastPath !== path) {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    }
    lastPath = path;
  }, [path]);
  return null;
}

function NotFound() {
  return (
    <Page title="Page not found" intro="There is no page at this address.">
      <p><Link to="/" className="underline underline-offset-4">Go to Today</Link></p>
    </Page>
  );
}

export function App() {
  const path = usePath();
  const found = match(path);
  return (
    <>
      <ThemeColor />
      {found?.route.bare ? <SearchDialog button={false} /> : (
        <>
          {/* A button, because a link to #main would change the route. */}
          <button type="button" className="sr-only rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50" onClick={() => document.querySelector<HTMLElement>("h1")?.focus()}>
            Skip to content
          </button>
          <TopBar path={path} />
        </>
      )}
      <ErrorBoundary key={path}>
        <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
          {found ? <found.route.View id={found.id} /> : <NotFound />}
          <Arrive path={path} />
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
