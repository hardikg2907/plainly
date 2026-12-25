/** Puts the counted answers into the four piles that the pictures use. */
export function piles(counts: Record<string, number>) {
  const out = { "14": 0, "30": 0, other: 0, none: 0 };
  for (const [k, n] of Object.entries(counts)) out[k === "14 days" ? "14" : k === "30 days" ? "30" : k === "no number" ? "none" : "other"] += n;
  return out;
}
