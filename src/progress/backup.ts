import { dayKey } from "@/lib/dates";
import { notify } from "@/lib/notice";
import { clean, get, type Progress } from "@/lib/store";
import { LESSON_LIST as LESSONS } from "@/content/outline";

export const MAX_BYTES = 2 * 1024 * 1024;
export type Read = { ok: true; data: Progress } | { ok: false; why: string };

export async function readBackup(file: File): Promise<Read> {
  if (file.size > MAX_BYTES) return { ok: false, why: "This file is larger than 2 MB, so it is not a Plainly file. Nothing changed. Choose the .json file that you exported here." };
  try {
    const data = clean(JSON.parse(await file.text()));
    return data ? { ok: true, data } : { ok: false, why: "This file does not come from Plainly. Nothing changed. Choose the .json file that you exported here." };
  } catch {
    return { ok: false, why: "This file can’t be read. Nothing changed. Choose the .json file that you exported here." };
  }
}

export function download(p: Progress) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  const name = `plainly-progress-${dayKey()}.json`;
  a.download = name;
  a.click();
  // Some browsers read the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return name;
}

export const exportProgress = () => notify(`Exported. The file is called ${download(get())}.`);

export const contents = (p: Progress) => ({
  lessons: LESSONS.filter((l) => p.lessons[l.id]?.done).length,
  answers: Object.values(p.marks).reduce((n, m) => n + m.length, 0),
  days: p.activeDays.length,
});
