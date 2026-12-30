import { CircleXIcon } from "lucide-react";
import { type ComponentType, lazy, Suspense, useRef, useState } from "react";
import { tellClear, useAccount } from "@/account/state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { LOGIN } from "@/lib/login";
import { go } from "@/lib/router";
import { notify } from "@/lib/notice";
import { STATIC } from "@/lib/static";
import { empty, get, type Progress, replaceAll, saveFailed } from "@/lib/store";
import { contents, exportProgress, readBackup } from "./backup";
import { forgetShown } from "@/streak/shown";
import { forgetSeen, readSeen, writeSeen } from "./seen";

const ROWS = [["lessons", "Lessons finished"], ["answers", "Answers"], ["days", "Study days"]] as const;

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
  const [file, setFile] = useState<Progress | null>(null);
  const [clearing, setClearing] = useState(asked);
  const [note, setNote] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const choose = async (f: File | undefined) => {
    if (!f) return;
    setNote("");
    const read = await readBackup(f);
    if (read.ok) setFile(read.data);
    else setNote(read.why);
  };
  const replace = () => {
    if (!file) return;
    const before = get();
    if (LOGIN) tellClear();
    replaceAll(file);
    setFile(null);
    if (saveFailed) setNote("The file is open in this tab, but your browser did not save it. Its storage may be full or blocked.");
    else notify("Imported. Your progress now comes from the file.", () => { if (LOGIN) tellClear(true); replaceAll(before); }, true);
  };
  const clear = () => {
    const before = get(), seen = readSeen();
    if (LOGIN) tellClear();
    replaceAll(empty());
    forgetSeen();
    forgetShown();
    setClearing(false);
    onCleared?.();
    go("/course");
    notify("Your progress is deleted.", () => { if (LOGIN) tellClear(true); replaceAll(before); writeSeen(seen); }, true);
  };
  const now = contents(get()), then = file ? contents(file) : now;

  return (
    <section id="saved-data" aria-labelledby="saved">
      <h2 id="saved" tabIndex={LOGIN ? -1 : undefined} className="type-section">Saved progress</h2>
      {LOGIN ? (
        <div className="mt-1">{STATIC ? ROOM : <Suspense fallback={ROOM}><AccountPart signingOut={signingOut} /></Suspense>}</div>
      ) : <p className="mt-1 mb-4 max-w-[65ch] text-muted-foreground">It lives only in this browser. Export a file to keep a copy, or to move to another computer.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={exportProgress}>Export</Button>
        <Button variant="outline" onClick={() => input.current?.click()}>Import a file</Button>
        <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Progress file" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="ghost" className="hover:text-bad" onClick={() => setClearing(true)}>Start over</Button>
      </div>
      {note ? <p role="alert" className="mt-3 flex items-start gap-2 text-bad"><CircleXIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.125rem] shrink-0" />{note}</p> : null}

      <Dialog open={file !== null} onOpenChange={(open) => { if (!open) setFile(null); }}>
        <DialogContent>
          <DialogTitle>Replace your progress?</DialogTitle>
          <DialogDescription>The file replaces everything in this browser{account ? " and in your account" : ""}. You can undo it for ten seconds.</DialogDescription>
          <table className="w-full text-left">
            <thead className="type-label text-muted-foreground"><tr><td /><th scope="col" className="py-1 font-medium">Now</th><th scope="col" className="font-medium">In the file</th></tr></thead>
            <tbody>
              {ROWS.map(([key, name]) => <tr key={key} className="border-t"><th scope="row" className="py-2 font-normal">{name}</th><td className="type-row">{now[key]}</td><td className="type-row">{then[key]}</td></tr>)}
            </tbody>
          </table>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Keep what I have</Button></DialogClose>
            <Button onClick={replace}>Replace it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={clearing} onOpenChange={setClearing}>
        <DialogContent>
          <DialogTitle>Start over?</DialogTitle>
          <DialogDescription>This deletes all your answers, your two counts and your study days from this browser{account ? ", your account and your other devices" : ""}. You can undo it for ten seconds. If you want a copy, export it first.</DialogDescription>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Keep my progress</Button></DialogClose>
            <Button variant="danger" onClick={clear}>Delete and start over</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
