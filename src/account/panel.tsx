import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Link } from "@/components/link";
import { notify } from "@/lib/notice";
import { exportProgress } from "@/progress/backup";
import { SignInButton } from "./sign-in-button";
import { current, type Kind, useAccount, watch } from "./state";

const actions = () => import("./actions");
const preload = () => void actions().catch(() => {});

const SAY: Record<Kind, (email: string) => string> = {
  saving: () => "Saving to your account",
  saved: (email) => `Signed in as ${email}. Everything is saved in your account.`,
  offline: () => "You are offline. Your work is saved in this browser, and goes to your account when you are online again.",
  down: () => "Your account can’t be reached now. Your work is saved in this browser. The site tries again by itself.",
  ended: () => "You are signed out. Your progress is still in this browser. Sign in again to save it to your account.",
  full: () => "Your account is full, so your newest work is saved only in this browser. Export a file to keep a copy.",
  old: () => "This page is from an older version. Load it again to save to your account.",
};
const OUT = "You are signed out.", STAYED = "Some of your work was not in your account yet, so your progress is still in this browser.";
const UNREACHED = "Your account can’t be reached now. Nothing changed. Try again.";

/** A sign-in that got its session, and never got its account into this browser. */
const unfinished = () => {
  try {
    return localStorage.getItem("plainly.arriving") !== null;
  } catch {
    return false;
  }
};

type Ask = "out" | "unsent" | "all" | "delete";

/** The offer to sign in, or the state of the account and what the reader can do with it. */
export default function AccountPart({ signingOut }: { signingOut?: boolean }) {
  const account = useAccount();
  const half = useSyncExternalStore(watch, unfinished) && (!account || account.kind === "ended");
  const [ask, setAsk] = useState<Ask | null>(() => (signingOut && account ? "out" : null));
  const [busy, setBusy] = useState(false);
  const [fault, setFault] = useState("");
  const [keep, setKeep] = useState(true);
  const opener = useRef<HTMLElement | null>(null);

  // Before the reader presses, so the press does not wait.
  useEffect(() => { if (account || half) preload(); }, [account !== null, half]);

  const open = (next: Ask) => {
    opener.current = document.activeElement as HTMLElement | null;
    setFault("");
    setKeep(true);
    setAsk(next);
  };
  // The button that opened the dialog can be gone, and then the title of this part takes the focus.
  const closed = (e: Event) => {
    e.preventDefault();
    (opener.current?.isConnected ? opener.current : document.getElementById("saved"))?.focus({ preventScroll: true });
  };
  const run = async (work: (a: Awaited<ReturnType<typeof actions>>) => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setFault("");
    const loaded = await actions().catch(() => null);
    // The actions throw words that are meant for the reader.
    if (!loaded) setFault(UNREACHED);
    else await work(loaded).catch((e: unknown) => setFault(e instanceof Error && e.message ? e.message : UNREACHED));
    setBusy(false);
  };
  const done = (text: string) => { setAsk(null); notify(text, undefined, true); };

  const signOut = (copy: boolean) => run(async (a) => {
    // With a copy in this browser, nothing is lost when the account can't be reached.
    const sent = await a.flush();
    // The account was deleted meanwhile, and the page says so.
    if (!current()) return setAsk(null);
    if (!sent && !copy) return setAsk("unsent");
    const gone = await a.signOut(copy);
    done(gone || copy ? OUT : `${OUT} ${STAYED}`);
  });
  const retry = () => run(async (a) => {
    const sent = await a.flush();
    if (!current()) return setAsk(null);
    if (!sent) return setFault("It still can’t be sent. Check your connection, and try again.");
    done((await a.signOut(false)) ? OUT : `${OUT} ${STAYED}`);
  });
  const lose = () => run(async (a) => { await a.signOut(false, true); done(OUT); });
  const everywhere = () => run(async (a) => {
    const gone = await a.signOutEverywhere();
    if (gone === null) return setAsk(null);
    done(gone ? "You are signed out on all devices." : `You are signed out on all devices. ${STAYED}`);
  });
  const remove = () => run(async (a) => { await a.deleteAccount(keep); done("Your account is deleted."); });

  const cancel = () => run(async (a) => {
    await a.cancelSignIn();
    notify("You are signed out.");
    document.getElementById("saved")?.focus({ preventScroll: true });
  });

  const alert = fault ? <p role="alert" className="type-label text-bad">{fault}</p> : null;
  const signedIn = account && account.kind !== "ended";

  return (
    <div className="mb-4 flex flex-col gap-3">
      {half ? (
        <>
          <p role="status" className="max-w-[65ch] text-muted-foreground">A sign-in in this browser is not finished.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="outline"><Link to={`/signed-in?to=${location.pathname}`}>Finish signing in</Link></Button>
            <Button variant="ghost" aria-disabled={busy} onClick={() => void cancel()}>Sign out</Button>
          </div>
          {alert}
        </>
      ) : account ? (
        <>
          <p role="status" className="max-w-[65ch] text-muted-foreground wrap-anywhere">{SAY[account.kind](account.email)}</p>
          {account.kind === "ended" ? <SignInButton /> : null}
          <div className="flex flex-wrap items-center gap-3">
            {account.kind === "old" ? <Button variant="outline" onClick={() => location.reload()}>Load the page again</Button> : null}
            <Button variant="outline" onClick={() => open("out")}>Sign out</Button>
            {signedIn ? (
              <>
                <Button variant="ghost" onClick={() => open("all")}>Sign out on all devices</Button>
                <Button variant="ghost" className="hover:text-bad" onClick={() => open("delete")}>Delete my account</Button>
              </>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <p className="max-w-[65ch] text-muted-foreground">Your progress is saved only in this browser. Sign in to use it on your other devices too.</p>
          <SignInButton />
          <p className="type-label max-w-[65ch] text-muted-foreground">We save your progress and your written answers. We don’t save your name or your email address. <Link to="/privacy" className="underline underline-offset-4">Privacy</Link></p>
        </>
      )}

      <Dialog open={ask === "out" || ask === "unsent"} onOpenChange={(to) => { if (!to) setAsk(null); }}>
        <DialogContent onCloseAutoFocus={closed}>
          <DialogTitle>Sign out?</DialogTitle>
          {ask === "unsent" ? (
            <>
              <DialogDescription>{signedIn ? "Some of your work is not in your account yet. If you sign out now, it is lost." : "Some of your work is perhaps not in your account. If you go on, that part is lost. Sign in again to save it, or save it as a file."}</DialogDescription>
              {alert}
              <DialogFooter className="sm:flex-wrap">
                {signedIn ? <Button autoFocus aria-disabled={busy} onClick={() => void retry()}>Try again</Button> : <Button autoFocus variant="outline" onClick={() => setAsk(null)}>Cancel</Button>}
                <Button variant="outline" onClick={exportProgress}>Save it as a file</Button>
                <Button variant="danger" aria-disabled={busy} onClick={() => void lose()}>Sign out and delete it</Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogDescription>Your progress stays in your account. We remove it from this browser, so the next person does not see it.</DialogDescription>
              {alert}
              <p role="status" className="type-label text-muted-foreground empty:hidden">{busy ? "Signing out" : ""}</p>
              {/* The first button takes the focus, and it is the one that changes nothing. */}
              <DialogFooter className="sm:flex-wrap">
                <Button variant="outline" onClick={() => setAsk(null)}>Stay signed in</Button>
                <Button variant="outline" aria-disabled={busy} onClick={() => void signOut(true)}>Keep a copy in this browser</Button>
                <Button aria-disabled={busy} onClick={() => void signOut(false)}>Sign out</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* It also removes the progress from this browser, so it asks first. */}
      <Dialog open={ask === "all"} onOpenChange={(to) => { if (!to) setAsk(null); }}>
        <DialogContent onCloseAutoFocus={closed}>
          <DialogTitle>Sign out on all devices?</DialogTitle>
          <DialogDescription>Your progress stays in your account. We remove it from this browser, and your other devices must sign in again.</DialogDescription>
          {alert}
          <p role="status" className="type-label text-muted-foreground empty:hidden">{busy ? "Signing out" : ""}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAsk(null)}>Stay signed in</Button>
            <Button aria-disabled={busy} onClick={() => void everywhere()}>Sign out on all devices</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={ask === "delete"} onOpenChange={(to) => { if (!to) setAsk(null); }}>
        <DialogContent onCloseAutoFocus={closed}>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>This deletes your progress and your texts from our records. It can’t be undone.</DialogDescription>
          <label className="flex items-center gap-3">
            <Checkbox checked={keep} onCheckedChange={(on) => setKeep(on === true)} />
            Keep my progress in this browser
          </label>
          {alert}
          <p role="status" className="type-label text-muted-foreground empty:hidden">{busy ? "Deleting your account" : ""}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAsk(null)}>Keep my account</Button>
            <Button variant="danger" aria-disabled={busy} onClick={() => void remove()}>Delete my account</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
