import { useEffect, useRef, useState } from "react";
import { EDGES } from "@/components/field";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notice";
import { go } from "@/lib/router";
import { STATIC } from "@/lib/static";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";
import { match } from "@/routes";
import type { Arrival } from "./actions";
import { fileNote, saveFile } from "./file";
import { SignInButton } from "./sign-in-button";

/** No page waits longer for the account. The work goes on without it. */
const PATIENCE = 5000;
const ROWS = [["lessons", "Lessons finished"], ["answers", "Answers"], ["days", "Study days"]] as const;
const FAILED = "The sign-in did not work. Nothing changed. Try again.";
const SAVED = "Your progress is saved to your account.";

type State = Exclude<Arrival, { kind: "done" }> | { kind: "wait" } | { kind: "stopped" } | { kind: "none" };

/** The address says where the reader pressed the button. Only a page of this site counts. */
function backTo() {
  const to = STATIC ? null : new URLSearchParams(location.search).get("to");
  return to && match(to) && to !== "/signed-in" ? to : "/course";
}
function first(): State {
  const error = STATIC ? null : new URLSearchParams(location.search).get("error");
  return error === null ? { kind: "wait" } : error === "access_denied" ? { kind: "stopped" } : { kind: "failed" };
}

const HEADS: Record<State["kind"], string> = {
  wait: "Getting your progress",
  ask: "Add the progress in this browser?",
  other: "This browser has the progress of another account",
  failed: FAILED,
  stopped: "You are not signed in. Nothing changed.",
  none: "You are not signed in",
};

/** The page after Google. */
export default function ArrivalPage() {
  useTitle("Signing in");
  const [state, setState] = useState(first);
  const [to] = useState(backTo);
  const [busy, setBusy] = useState("");
  const [fault, setFault] = useState("");
  const asked = useRef<Promise<Arrival> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const kind = state.kind;

  const leave = (said: string) => { go(to, true); notify(said, undefined, true); };

  useEffect(() => {
    if (first().kind !== "wait") return;
    // Opened by hand, the address says nothing about where it came from.
    const byHand = !new URLSearchParams(location.search).has("to");
    let here = true, late = false;
    const timer = setTimeout(() => {
      late = true;
      leave("This takes longer than usual. Your work is saved in this browser.");
    }, PATIENCE);
    asked.current ??= import("./actions").then((a) => a.arrive()).catch((): Arrival => ({ kind: "failed" }));
    void asked.current.then((found) => {
      clearTimeout(timer);
      if (late) {
        if (found.kind === "done") notify(found.moved ? SAVED : "You are signed in.");
        else notify(found.kind === "failed" ? FAILED : "To finish signing in, open Settings.");
        return;
      }
      if (!here) return;
      if (found.kind === "done") leave(found.moved ? SAVED : "You are signed in.");
      else setState(found.kind === "failed" && byHand ? { kind: "none" } : found);
    });
    return () => { here = false; clearTimeout(timer); };
  }, []);

  // The part with the focus is gone after a change, and the new title says what happened.
  useEffect(() => { if (kind !== "wait") heading.current?.focus({ preventScroll: true }); }, [kind]);

  const choose = (work: () => Promise<unknown>, said: string, doing = "Saving to your account") => {
    if (busy) return;
    setBusy(doing);
    setFault("");
    work().then(() => leave(said), (e: unknown) => { setBusy(""); setFault(e instanceof Error && e.message ? e.message : FAILED); });
  };

  const cancel = <Button size="lg" variant="ghost" aria-disabled={busy !== ""} onClick={() => choose(() => import("./actions").then((a) => a.cancelSignIn()), "You are signed out. Nothing in this browser changed.", "Signing out")}>Cancel and sign out</Button>;

  return (
    <main className={cn(EDGES, "flex min-h-dvh flex-col justify-center py-10")}>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <h1 ref={heading} tabIndex={-1} className="type-page text-balance">{HEADS[kind]}</h1>
        {state.kind === "ask" ? (
          <>
            <p className="text-[1.0625rem] text-muted-foreground">Your account already has progress. Add what is in this browser only if it is yours.</p>
            <table className="w-full text-left">
              <thead className="type-label text-muted-foreground"><tr><td /><th scope="col" className="py-1 pr-4 font-medium">In this browser</th><th scope="col" className="font-medium">In your account</th></tr></thead>
              <tbody>
                {ROWS.map(([key, name]) => <tr key={key} className="border-t"><th scope="row" className="py-2 pr-4 font-normal">{name}</th><td className="type-row">{state.here[key]}</td><td className="type-row">{state.there[key]}</td></tr>)}
              </tbody>
            </table>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" aria-disabled={busy !== ""} onClick={() => choose(state.add, SAVED)}>Add it to my account</Button>
              <Button size="lg" variant="outline" aria-disabled={busy !== ""} onClick={() => choose(state.useAccount, "You are signed in.")}>Use only my account</Button>
              {cancel}
            </div>
          </>
        ) : null}
        {state.kind === "other" ? (
          <>
            <p className="text-[1.0625rem] text-muted-foreground">
              {state.unsent ? `It is not added to your account. Some of it is perhaps not saved in the other account. If you go on, that part is lost, so save it as a file first.${fileNote()}` : "It is not added to your account. All of it is saved in the other account, so yours can take its place here."}
            </p>
            <div className="flex flex-wrap gap-3">
              {state.unsent ? <Button size="lg" onClick={saveFile}>Save it as a file</Button> : null}
              <Button size="lg" variant={state.unsent ? "outline" : "default"} aria-disabled={busy !== ""} onClick={() => choose(state.useAccount, "You are signed in.")}>Use my account</Button>
              {cancel}
            </div>
          </>
        ) : null}
        {kind === "failed" || kind === "stopped" || kind === "none" ? (
          <>
            <SignInButton />
            <Button asChild variant="outline" className="w-fit"><Link to={to}>Go on without signing in</Link></Button>
          </>
        ) : null}
        <p role="status" className="type-label text-muted-foreground empty:hidden">{busy}</p>
        {fault ? <p role="alert" className="type-label text-bad">{fault}</p> : null}
      </div>
    </main>
  );
}
