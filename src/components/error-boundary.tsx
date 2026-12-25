import { TriangleAlertIcon } from "lucide-react";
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
      <main className="grid min-h-[calc(100dvh-3.5rem)] place-content-center px-5 py-10" role="alert">
        <TriangleAlertIcon aria-hidden="true" className="mb-4 size-8 text-bad" />
        <h1 tabIndex={-1} className="type-page max-w-xl">Something went wrong on this page.</h1>
        <p className="mt-3 max-w-xl text-[1.0625rem] text-muted-foreground">Your saved progress is still in this browser. The site may have changed since you opened it, so load the page again first.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => location.reload()}>Load again</Button>
          <Button variant="outline" onClick={() => { location.hash = "/"; location.reload(); }}>Back to the course</Button>
        </div>
      </main>
    );
  }
}
