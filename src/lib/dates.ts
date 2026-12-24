export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseDay = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y!, m! - 1, d!); };
export const addDays = (k: string, n: number) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const daysBetween = (a: string, b: string) => Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);
export const weekday = (k: string) => parseDay(k).getDay();
export const sayDay = (k: string, today = dayKey()) => {
  const n = daysBetween(today, k);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n > 1 && n < 7) return `on ${parseDay(k).toLocaleDateString("en-GB", { weekday: "long" })}`;
  return `on ${parseDay(k).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`;
};

/** One sentence for the return day, so that every page says it the same way. */
export const backOn = (day: string) => `This question comes back ${sayDay(day)}, with three other cases.`;
