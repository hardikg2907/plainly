import { useState } from "react";
import { Button } from "@/components/ui/button";
import { get } from "@/lib/store";
import { hasChosen, isOn, useSounds } from "./choice";
import { turnSounds } from "./play";

/** One quiet line after the first lesson, for a reader who has not chosen yet. */
export function SoundOffer() {
  const [offers] = useState(() => !hasChosen() && !isOn() && Object.values(get().lessons).filter((l) => l.done).length === 1);
  const on = useSounds();
  if (!offers) return null;
  return (
    <div className="-my-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground">
      <p role="status">{on ? "Sounds are on. You find them in the settings." : "Plainly can play quiet sounds when you answer and when you finish."}</p>
      <Button variant="outline" size="sm" onClick={() => turnSounds(!on)}>{on ? "Turn sounds off" : "Turn sounds on"}</Button>
    </div>
  );
}
