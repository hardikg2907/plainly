import { dayKey } from "@/lib/dates";
import { counted } from "@/lib/store";
import type { Kept, Progress } from "./progress-data";
import { decide } from "./record";

/* What a reader does with a text that another device replaced. The key is "draft.<key>" or "work.<id>". */

const own = <T,>(all: Record<string, T>, id: string) => (Object.hasOwn(all, id) ? all[id] : undefined);
const withList = (p: Progress, key: string, list: Kept[]): Progress["kept"] => {
  const { [key]: _, ...rest } = p.kept;
  return list.length ? { ...rest, [key]: list } : rest;
};
const timed = (p: Progress, keys: string[], at: number) => ({ ...p.times, ...Object.fromEntries(keys.map((k) => [k, at])) });
/** It keeps a time, so that it stays gone. */
export const dropKept = (key: string, at: number) =>
  decide((p, now) => ({ ...p, kept: withList(p, key, (own(p.kept, key) ?? []).filter((k) => k.at !== at)), times: timed(p, [`kept.${key}.${at}`], now) }));
/** The kept text goes into its box, and the text from there takes its place. `start` is the code that the box begins from now, and it shows no text that belongs to another one. */
export const takeKept = (key: string, at: number, start?: string) => decide((p, now) => {
  const list = own(p.kept, key) ?? [], taken = list.find((k) => k.at === at);
  if (!taken) return p;
  const kind = key.slice(0, key.indexOf(".")), id = key.slice(kind.length + 1), work = own(p.work, id), { text } = taken, on = start ?? work?.on ?? taken.on;
  // A new attempt at a return question starts with the same cases as in check.tsx.
  const draft = own(p.drafts, id) ?? { day: dayKey(), stage: "write" as const, text: "", set: id.startsWith("c-") ? 1 + (counted(p, id.slice(2)).length % 2) : 0, picks: [], at: 0 };
  const old = kind === "draft" ? draft.text : (work?.text ?? ""), stays = old.trim() !== "" && old !== text;
  const kept = withList(p, key, [...(stays ? [{ text: old, at: now, ...(work?.on === undefined ? {} : { on: work.on }) }] : []), ...list.filter((k) => k !== taken)]);
  return {
    ...p, kept, times: timed(p, [key, `kept.${key}.${at}`, ...(stays ? [`kept.${key}.${now}`] : [])], now),
    ...(kind === "draft" ? { drafts: { ...p.drafts, [id]: { ...draft, text } } } : { work: { ...p.work, [id]: { text, ...(on === undefined ? {} : { on }) } } }),
  };
});
