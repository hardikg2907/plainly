import { CircleXIcon } from "lucide-react";
import { type ComponentType, lazy, Suspense, useRef, useState } from "react";
import { useAccount } from "@/account/state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { LOGIN } from "@/lib/login";
import { go } from "@/lib/router";
import { notify } from "@/lib/notice";
import { STATIC } from "@/lib/static";
import { empty } from "@/lib/store";
import { type Backup, exportProgress, preloadFile, readBackup, replaceEverything } from "./backup";
import { forgetShown } from "@/streak/shown";
import { forgetSeen, readSeen, writeSeen } from "./seen";

const ImportDialog = lazy(() => import("./import-dialog"));

type Part = ComponentType<{ signingOut?: boolean }>;
// `LOGIN ?` here and below, so that a build without a login carries none of this.
const AccountPart = LOGIN ? lazy<Part>(() => import("@/account/panel").catch(() => ({ default: () => <p className="mb-4 text-muted-foreground">Your account part did not load. Load the page again.</p> }))) : () => null;
/** Keeps the room of the part, also in the written page, so that nothing below it jumps. */
const ROOM = <div className="mb-4 min-h-36"><p className="max-w-[65ch] text-muted-foreground">Your progress is saved only in this browser.</p></div>;

interface Props {
  /** Opens with the question of "Sign out". */
  signingOut?: boolean;
  /** Opens with the question of "Start over". */
  clearing?: boolean;
  /** Everything is deleted, and the page goes to the course. */
  onCleared?: () => void;
}

export function SavedData({ clearing: asked = false, signingOut, onCleared }: Props) {
  const account = LOGIN ? useAccount() : null;
  const [file, setFile] = useState<Backup | null>(null);
  const [asking, setAsking] = useState(false);
  const [clearing, setClearing] = useState(asked);
  const [note, setNote] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const choose = async (f: File | undefined) => {
    if (!f) return;
    setNote("");
    const read = await readBackup(f);
    if (!read.ok) return setNote(read.why);
    setFile(read);
    setAsking(true);
  };
  const replace = () => {
    if (!file) return;
    const { saved, undo } = replaceEverything(file);
    setAsking(false);
    if (!saved) setNote("The file is open in this tab, but your browser did not save it. Its storage may be full or blocked.");
    else notify("Imported. Your progress now comes from the file.", undo, true);
  };
  const clear = () => {
    const seen = readSeen(), { undo } = replaceEverything({ data: empty(), texts: new Map() });
    forgetSeen();
    forgetShown();
    setClearing(false);
    onCleared?.();
    go("/course");
    notify("Your progress is deleted.", () => { undo(); writeSeen(seen); }, true);
  };

  return (
    <section id="saved-data" aria-labelledby="saved">
      <h2 id="saved" tabIndex={LOGIN ? -1 : undefined} className="type-section">Saved progress</h2>
      {LOGIN ? (
        <div className="mt-1">{STATIC ? ROOM : <Suspense fallback={ROOM}><AccountPart signingOut={signingOut} /></Suspense>}</div>
      ) : <p className="mt-1 mb-4 max-w-[65ch] text-muted-foreground">It lives only in this browser. Export a file to keep a copy, or to move to another computer.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onMouseEnter={preloadFile} onFocus={preloadFile} onClick={exportProgress}>Export</Button>
        <Button variant="outline" onMouseEnter={preloadFile} onFocus={preloadFile} onClick={() => input.current?.click()}>Import a file</Button>
        <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Progress file" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="ghost" className="hover:text-bad" onClick={() => setClearing(true)}>Start over</Button>
      </div>
      {note ? <p role="alert" className="mt-3 flex items-start gap-2 text-bad"><CircleXIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.125rem] shrink-0" />{note}</p> : null}

      {file ? <Suspense fallback={null}><ImportDialog file={file} open={asking} onClose={() => setAsking(false)} onReplace={replace} /></Suspense> : null}

      <Dialog open={clearing} onOpenChange={setClearing}>
        <DialogContent>
          <DialogTitle>Start over?</DialogTitle>
          <DialogDescription>This deletes all your answers, your notes, your code, your two counts and your study days from this browser{account ? ", your account and your other devices" : ""}. You can undo it for ten seconds. If you want a copy, export it first.</DialogDescription>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Keep my progress</Button></DialogClose>
            <Button variant="danger" onClick={clear}>Delete and start over</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
