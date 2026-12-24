import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { SaveWarning } from "./parts";
import { StudyDays } from "./study-days";

export interface StudyBoxProps { open: boolean; onOpenChange: (open: boolean) => void; onClosed: (e: Event) => void }

export default function StudyBox({ open, onOpenChange, onClosed }: StudyBoxProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={onClosed}>
        <DialogTitle>Study days</DialogTitle>
        <DialogDescription className="text-[15px]">Your week on this page follows these days. Only a missed study day ends your streak.</DialogDescription>
        <StudyDays />
        <SaveWarning />
        <DialogFooter>
          <DialogClose asChild><Button>Done</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
