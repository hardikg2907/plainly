const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const inWords = (n: number) => WORDS[n] ?? String(n);

/** A measured number, as a sentence says it. */
export const pieces = (n: number) => `${inWords(n)} ${n === 1 ? "piece" : "pieces"}`;
/** To the nearest half second, for a sentence with "about". */
export function seconds(ms: number) {
  const halves = Math.max(1, Math.round(ms / 500)), whole = Math.floor(halves / 2);
  if (!whole) return "half a second";
  return `${inWords(whole)}${halves % 2 ? " and a half" : ""} ${halves === 2 ? "second" : "seconds"}`;
}
