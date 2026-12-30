import type { Kept } from "@/account/progress-data";
import { tellClear } from "@/account/state";
import { LESSON_LIST as LESSONS } from "@/content/outline";
import { LOGIN } from "@/lib/login";
import { notify } from "@/lib/notice";
import { get, type Progress, replaceAll, saveFailed } from "@/lib/store";
import { putTexts, savedTexts, type Texts } from "./texts";

/** Everything that the reader wrote. A file from before the texts were in it has only `data`. `kept` has the texts that another device replaced. */
export interface Backup { data: Progress; texts?: Texts; kept?: Record<string, Kept[]> }
export type Read = ({ ok: true } & Backup) | { ok: false; why: string };

const load = () => import("./file");
export const preloadFile = () => void load().catch(() => {});
export const readBackup = (file: File) => load().then((m) => m.read(file), (): Read => ({ ok: false, why: "The site could not open the file. Nothing changed. Check your connection, load the page again and try again." }));
export const exportProgress = () => void load().then((m) => m.save(), () => notify("The file could not be made. Check your connection, load the page again and try again."));

/** Puts this in the place of everything that the reader wrote. Without `texts`, the ones in this browser stay. */
export function replaceEverything({ data, texts, kept = {} }: Backup) {
  const put = (p: Progress, all?: Texts) => { if (all) return putTexts(all, () => replaceAll(p)); replaceAll(p); return true; };
  const before = get(), old = texts && savedTexts();
  if (LOGIN) tellClear(false, texts && kept);
  const fits = put(data, texts);
  return { saved: fits && !saveFailed, undo: () => { if (LOGIN) tellClear(true); put(before, old); } };
}

export const contents = (p: Progress) => ({
  lessons: LESSONS.filter((l) => p.lessons[l.id]?.done).length,
  answers: Object.values(p.marks).reduce((n, m) => n + m.length, 0),
  days: p.activeDays.length,
});
