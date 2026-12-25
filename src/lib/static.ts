/** True while the build writes the pages. There is no reader yet, so no screen size, no theme and no saved progress. */
export const STATIC = typeof window === "undefined";
