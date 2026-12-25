import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SaveWarning } from "@/progress/parts";
import { SavedData } from "@/progress/saved-data";
import { StudyDays } from "@/progress/study-days";

export interface SettingsProps { open: boolean; onOpenChange: (open: boolean) => void; onClosed: (e: Event) => void }

export default function Settings({ open, onOpenChange, onClosed }: SettingsProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={onClosed} className="max-h-[calc(100dvh-2rem)] gap-7 overflow-y-auto sm:max-w-[560px]">
        <DialogTitle>Settings</DialogTitle>
        <DialogDescription className="sr-only">Choose your study days, and export, import or delete your progress.</DialogDescription>
        <StudyDays />
        <SaveWarning />
        <SavedData />
      </DialogContent>
    </Dialog>
  );
}
