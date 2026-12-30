import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SaveWarning } from "@/progress/parts";
import { SoundChoice } from "@/sound/switch";
import { SavedData } from "@/progress/saved-data";
import { StudyDays } from "@/progress/study-days";
import { openPanel, type PanelProps } from "./panels";
import { ThemeChoice } from "./theme-choice";

export default function Settings({ ask, open, onOpenChange, onClosed }: PanelProps) {
  // The reader asked for this part by name, and it stands under the edge of a low window.
  useEffect(() => { if (ask) document.getElementById("saved-data")?.scrollIntoView?.({ block: "nearest" }); }, [ask]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={onClosed} className="max-h-[calc(100dvh-2rem)] gap-7 overflow-y-auto sm:max-w-[35rem]">
        <DialogTitle className="type-page">Settings</DialogTitle>
        <DialogDescription className="sr-only">Theme, sounds, study days, saved progress and keys.</DialogDescription>
        <ThemeChoice />
        <SoundChoice />
        <StudyDays />
        <SaveWarning />
        <SavedData clearing={ask === "start-over"} signingOut={ask === "sign-out"} onCleared={() => onOpenChange(false)} />
        <section aria-labelledby="keys-title" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="keys-title" className="type-section">Keys</h2>
            <p className="mt-1 text-muted-foreground">Everything here also works without a mouse.</p>
          </div>
          <Button variant="outline" onClick={() => openPanel("keys")}>Show all keys</Button>
        </section>
      </DialogContent>
    </Dialog>
  );
}
