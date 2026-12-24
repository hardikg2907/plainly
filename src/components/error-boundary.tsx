import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** A view that fails shows a plain message and a way back, not a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-2xl px-5 py-16" role="alert">
        <h1 tabIndex={-1} className="font-serif text-[28px] font-medium">Something went wrong on this page.</h1>
        <p className="prose-teach mt-3">Your progress is saved. Load the page again, or go back to the start.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => location.reload()}>Load again</Button>
          <Button variant="outline" onClick={() => { location.hash = "/"; location.reload(); }}>Back to Today</Button>
        </div>
      </main>
    );
  }
}
