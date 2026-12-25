import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { run } from "./actions";
import type { Entry } from "./match";
import SearchPanel from "./search-panel";

export interface SearchBoxProps { open: boolean; onOpenChange: (open: boolean) => void; onGo: (to: string, act?: () => void) => void; onClosed: (e: Event) => void }

export default function SearchBox({ open, onOpenChange, onGo, onClosed }: SearchBoxProps) {
  const choose = (e: Entry) => { const { act } = e; onGo(e.to, act ? () => run(act) : undefined); };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={onClosed} className="top-4 block translate-y-0 overflow-hidden p-0 data-[state=closed]:animate-rise-out data-[state=open]:animate-drop-in sm:top-[12vh] sm:max-w-2xl">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Search lessons, drills, projects, words, interview questions, pages and actions.</DialogDescription>
        <SearchPanel onGo={choose} />
      </DialogContent>
    </Dialog>
  );
}
