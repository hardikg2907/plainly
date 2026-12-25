/** Saved progress names the end of a lesson like this, because it stands after the steps. */
export const LAST = "end";

/** The name of a saved step. Empty is the first screen, and anything that is not a name goes there too. */
export const stepName = (step: unknown) => (typeof step === "string" && /^[a-z0-9-]{0,40}$/.test(step) ? step : "");
