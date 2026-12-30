import { notify } from "@/lib/notice";
import { get } from "@/lib/store";
import { download } from "@/progress/backup";
import { allKept } from "./state";

/* The file that a reader can save before the progress leaves this browser. The site's own export has no texts of drills and builds. */

const TEXT = "plainly.draft.";
/** The code of a finished build is saved together with the code that it began from. */
function plain(id: string, saved: string) {
  if (!id.endsWith(".done")) return saved;
  try {
    const [, text] = JSON.parse(saved) as unknown[];
    return typeof text === "string" ? text : saved;
  } catch {
    return saved;
  }
}
/** Each text under the name of its box. */
function texts() {
  const all: Record<string, string> = {};
  for (const key of Object.keys(localStorage)) if (key.startsWith(TEXT)) all[`work.${key.slice(TEXT.length)}`] = plain(key, localStorage.getItem(key)!);
  for (const [name, list] of Object.entries(allKept())) list.forEach((k, i) => { all[`kept.${name}.${i + 1}`] = k.text; });
  return all;
}
/** For the reader, when there are such texts. */
export const fileNote = () => (Object.keys(texts()).length ? " Your notes and code are in the file as text. “Import a file” brings back only the rest." : "");
export function saveFile() {
  const all = texts(), file = { ...get(), ...(Object.keys(all).length ? { texts: all } : {}) };
  notify(`Exported. The file is called ${download(file)}.`);
}
