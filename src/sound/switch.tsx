import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { useSounds } from "./choice";
import { turnSounds } from "./play";

/** The switch in the settings. */
export function SoundChoice() {
  const on = useSounds(), id = useId();
  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="type-section mb-3">Sounds</h2>
      <div className="flex gap-3">
        <Checkbox id={id} className="mt-0.5" checked={on} aria-describedby={`${id}-more`} onCheckedChange={(now) => turnSounds(now === true)} />
        <div>
          <label htmlFor={id} className="block font-medium">Play quiet sounds</label>
          <p id={`${id}-more`} className="text-muted-foreground">A soft tap on wood when you answer, go on and finish. The screen always shows the same.</p>
        </div>
      </div>
    </section>
  );
}
