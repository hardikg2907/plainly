import { lazy } from "react";
import { get, type Progress, useSelect } from "@/lib/store";
import { nextStep } from "@/progress/logic";

const loadWelcome = () => import("./welcome").then((m) => ({ default: m.Welcome }));
const loadToday = () => import("./today");
const Welcome = lazy(loadWelcome);
const Today = lazy(loadToday);
const isFirst = (p: Progress) => nextStep(p).kind === "welcome";

// Starts before the first render, so the page behind this choice comes sooner.
(isFirst(get()) ? loadWelcome() : loadToday()).catch(() => {});

/** The first visit and every later one need different code, so each loads only its own. */
export default function Home() {
  return useSelect(isFirst) ? <Welcome /> : <Today />;
}
