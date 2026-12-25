import { type ComponentType, type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BuildStep } from "@/content/types";
import { whenIdle } from "@/lib/idle";
import { reloadFor } from "@/lib/reload";
import { Foot, MainButton, Screen } from "./screen";

export interface BuildProps {
  /** The id of the lesson. */
  lesson: string;
  step: BuildStep;
  /** False one step before it, when everything gets ready unseen. */
  active: boolean;
  bar: ReactNode;
  onBack?: () => void;
  onNext: () => void;
}

let View: ComponentType<BuildProps> | undefined;
export const loadBuild = () => import("./build").then((m) => { View = m.default; });

/** The step where the reader writes code. The editor, Python and the data are large, so they load for this step only. */
export function BuildPlace(props: BuildProps) {
  const { active, bar, onBack, onNext } = props;
  const [, setLoaded] = useState(View !== undefined);
  const [failed, setFailed] = useState(false);
  const load = () => {
    setFailed(false);
    loadBuild().then(() => setLoaded(true), (error) => { if (!reloadFor(error)) setFailed(true); });
  };
  useEffect(() => {
    if (View) return;
    if (active) load();
    else return whenIdle(() => loadBuild().then(() => setLoaded(true)));
  }, [active]);

  if (View) return <View {...props} />;
  if (!active) return null;
  return (
    <Screen bar={bar} foot={<Foot onBack={onBack} two><MainButton disabled={!failed} enter={failed} onClick={load}>{failed ? "Try again" : "Loading"}</MainButton><Button variant="ghost" size="lg" onClick={onNext}>Skip for now</Button></Foot>}>
      <main className="lesson-page lesson-alone">
        <div className="lesson-text">
          <h2 tabIndex={-1} id="ask" className="lesson-ask">{props.step.title}</h2>
          <p role={failed ? "alert" : "status"} className="type-teach mt-4 mb-auto">{failed ? "The code editor did not load. Check your connection, then try again." : "The code editor is loading."}</p>
        </div>
      </main>
    </Screen>
  );
}
