import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import SearchPanel from "./search-panel";

export interface SearchBoxProps { open: boolean; onOpenChange: (open: boolean) => void; onGo: (to: string) => void; onClosed: (e: Event) => void }

export default function SearchBox({ open, onOpenChange, onGo, onClosed }: SearchBoxProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={onClosed} className="top-4 block translate-y-0 overflow-hidden p-0 data-[state=closed]:animate-rise-out data-[state=open]:animate-drop-in sm:top-[12vh] sm:max-w-2xl">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Search lessons, drills, take-homes, words, interview questions and pages.</DialogDescription>
        <SearchPanel onGo={onGo} />
      </DialogContent>
    </Dialog>
  );
}
