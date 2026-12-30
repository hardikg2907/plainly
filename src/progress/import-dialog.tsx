import { useAccount } from "@/account/state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { LOGIN } from "@/lib/login";
import { get } from "@/lib/store";
import { type Backup, contents } from "./backup";
import { countTexts, savedTexts } from "./texts";

const ROWS = [["lessons", "Lessons finished"], ["answers", "Answers"], ["days", "Study days"], ["texts", "Notes and code"]] as const;
const count = ({ data, texts }: Backup) => ({ ...contents(data), texts: texts && countTexts(texts) });

interface Props { file: Backup; open: boolean; onClose: () => void; onReplace: () => void }

/** The question before an import. It loads after the reader chose a file. */
export default function ImportDialog({ file, open, onClose, onReplace }: Props) {
  const account = LOGIN ? useAccount() : null;
  const now = count({ data: get(), texts: savedTexts() }), then = count(file);
  return (
    <Dialog open={open} onOpenChange={(to) => { if (!to) onClose(); }}>
      <DialogContent>
        <DialogTitle>Replace your progress?</DialogTitle>
        <DialogDescription>
          The file replaces {file.texts ? "everything" : "your progress"} in this browser{account ? " and in your account" : ""}. You can undo it for ten seconds.
          {file.texts ? "" : " It is an older file, without your notes and code, so those stay as they are."}
          {LOGIN && !account && file.kept && Object.keys(file.kept).length ? " It also has texts that another device replaced. To get them back too, sign in before you import it." : ""}
        </DialogDescription>
        <table className="w-full text-left">
          <thead className="type-label text-muted-foreground"><tr><td /><th scope="col" className="py-1 font-medium">Now</th><th scope="col" className="font-medium">In the file</th></tr></thead>
          <tbody>
            {ROWS.map(([key, name]) => then[key] === undefined ? null : <tr key={key} className="border-t"><th scope="row" className="py-2 font-normal">{name}</th><td className="type-row">{now[key]}</td><td className="type-row">{then[key]}</td></tr>)}
          </tbody>
        </table>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Keep what I have</Button></DialogClose>
          <Button onClick={onReplace}>Replace it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
