import { Component, type ReactNode, use, useState } from "react";
import { Button } from "@/components/ui/button";
import { reloadFor, reloading } from "@/lib/reload";

const never = new Promise<never>(() => {});
/** Suspends until the reload replaces the page, so the old page stays and no error shows first. */
const Hold = () => use(never);

/** For code that loads after a press. Pass the failure to the returned function. */
export function useLoadFailure() {
  const [failure, setFailure] = useState<Error>();
  if (failure) throw failure;
  // Offline, an error page would take away a page that still works.
  return (error: Error) => { if (navigator.onLine && !reloadFor(error)) setFailure(error); };
}

/** A view that fails shows a plain message and a way back, not a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError(error: unknown) {
    // The reload is for a new page, which starts at the top, not where the old one was scrolled.
    if (reloadFor(error)) history.scrollRestoration = "manual";
    return { failed: true };
  }
  componentDidCatch() {
    if (!reloading()) document.title = "Something went wrong · Plainly";
  }
  render() {
    if (!this.state.failed) return this.props.children;
    if (reloading()) return <Hold />;
    return (
      <main className="mx-auto max-w-2xl px-5 pt-10 pb-20 min-[900px]:pt-14" role="alert">
        <h1 tabIndex={-1} className="font-serif text-[28px] leading-tight font-medium min-[900px]:text-[32px]">Something went wrong on this page.</h1>
        <p className="prose-teach mt-3 text-muted-foreground">Your saved progress is still in this browser. The site may have changed since you opened it, so load the page again first.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => location.reload()}>Load again</Button>
          <Button variant="outline" onClick={() => { location.hash = "/"; location.reload(); }}>Back to Today</Button>
        </div>
      </main>
    );
  }
}
