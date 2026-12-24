import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { go } from "@/lib/router";
import { empty, get, type Progress, replaceAll, saveFailed } from "@/lib/store";
import { contents, download, readBackup } from "./backup";
import { forgetSeen } from "./seen";

const ROWS = [["lessons", "Lessons done"], ["answers", "Answers"], ["days", "Study days"]] as const;

export function SavedData() {
  const [file, setFile] = useState<Progress | null>(null);
  const [clearing, setClearing] = useState(false);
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
    replaceAll(file);
    setFile(null);
    setNote(saveFailed ? "The file is open in this tab, but your browser did not save it." : "Your progress now comes from the file.");
  };
  const clear = () => {
    replaceAll(empty());
    forgetSeen();
    go("/");
  };
  const now = contents(get()), then = file ? contents(file) : now;

  return (
    <section aria-labelledby="saved" className="border-t pt-8">
      <h2 id="saved" className="font-semibold">Your saved progress</h2>
      <p className="mt-1 mb-4 max-w-[65ch] text-muted-foreground">It lives only in this browser. Export a file to keep a copy, or to move to another computer.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => download(get())}>Export</Button>
        <Button variant="outline" onClick={() => input.current?.click()}>Import a file</Button>
        <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Progress file" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="ghost" onClick={() => setClearing(true)}>Start over</Button>
      </div>
      <p aria-live="polite" className="mt-3 min-h-6">{note}</p>

      <Dialog open={file !== null} onOpenChange={(open) => { if (!open) setFile(null); }}>
        <DialogContent>
          <DialogTitle>Replace your progress?</DialogTitle>
          <DialogDescription className="text-[15px]">The file replaces everything in this browser. You can’t undo this.</DialogDescription>
          <table className="w-full text-left">
            <thead className="text-[14px] text-muted-foreground"><tr><td /><th scope="col" className="py-1 font-medium">Now</th><th scope="col" className="font-medium">In the file</th></tr></thead>
            <tbody>
              {ROWS.map(([key, name]) => <tr key={key} className="border-t"><th scope="row" className="py-2 font-normal">{name}</th><td className="font-serif text-[19px]">{now[key]}</td><td className="font-serif text-[19px]">{then[key]}</td></tr>)}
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
          <DialogDescription className="text-[15px]">This deletes all your answers, your score and your streak from this browser. You can’t undo this. If you want a copy, export it first.</DialogDescription>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Keep my progress</Button></DialogClose>
            <Button className="bg-bad hover:bg-bad/85" onClick={clear}>Delete and start over</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
