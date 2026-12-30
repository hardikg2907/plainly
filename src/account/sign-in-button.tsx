import { useEffect, useState } from "react";

const actions = () => import("./actions");
const preload = () => void actions().catch(() => {});
const FAILED = "The sign-in did not work. Nothing changed. Try again.";

/** Google's own picture of the button, so it looks as Google asks. `on-light` and `on-dark` follow the theme. */
export function SignInButton() {
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [fault, setFault] = useState("");

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), 500);
    return () => clearTimeout(timer);
  }, [busy]);
  // Back from Google, the browser can show this page as it was left.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) { setBusy(false); setSlow(false); } };
    addEventListener("pageshow", back);
    return () => removeEventListener("pageshow", back);
  }, []);

  const press = () => {
    if (busy) return;
    setBusy(true);
    setFault("");
    const stop = (why: string) => { setBusy(false); setSlow(false); setFault(why); };
    // `signIn` throws words that are meant for the reader.
    actions().then((a) => a.signIn(location.pathname).catch((e: unknown) => stop(e instanceof Error && e.message ? e.message : FAILED)), () => stop(FAILED));
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" aria-label="Sign in with Google" aria-disabled={busy} onClick={press} onMouseEnter={preload} onFocus={preload} onTouchStart={preload}
        className="press w-fit rounded-[0.3125rem] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring aria-disabled:opacity-60">
        <img src="/account/google-light.svg" alt="" width={180} height={40} className="on-light h-[max(2.75rem,40px)] w-auto" />
        <img src="/account/google-dark.svg" alt="" width={180} height={40} className="on-dark h-[max(2.75rem,40px)] w-auto" />
      </button>
      <p role="status" className="type-label text-muted-foreground empty:hidden">{busy && slow ? "Opening Google" : ""}</p>
      {fault ? <p role="alert" className="type-label w-full text-bad">{fault}</p> : null}
    </div>
  );
}
