import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SaveWarning } from "./parts";
import { StudyDays } from "./study-days";

export function StudyDialog() {
  return (
    <Dialog>
      <DialogTrigger className="rounded-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Change study days</DialogTrigger>
      <DialogContent>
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
