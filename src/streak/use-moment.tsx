import { useEffect, useState } from "react";
import { STILL, useMedia } from "@/lib/media";
import { Moment } from "./moment";
import { isEarned, isWaiting, markShown } from "./shown";

const loadFire = () => import("./fire");

/**
 * For an end screen: the moment of the study day, or nothing when today already had it.
 * Give it a place next to the result. It fills that place, and the place needs a height.
 */
export function useStudyMoment() {
  const [show] = useState(isEarned);
  useEffect(() => { if (show) markShown(); }, [show]);
  return show ? <Moment load={loadFire} /> : undefined;
}

/** For the last question before an end screen: loads and prepares the fire, so that it starts at once. */
export function useWarmMoment(last: boolean) {
  const still = useMedia(STILL);
  useEffect(() => {
    if (!last || !isWaiting()) return;
    let gone = false, cool = () => {};
    // Without it, the end screen shows a still picture.
    loadFire().then((fire) => { if (!gone && !still) { fire.warm(); cool = fire.cool; } }).catch(() => {});
    return () => { gone = true; cool(); };
  }, [last, still]);
}
