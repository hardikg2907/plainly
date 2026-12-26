import { loadPopover } from "@/components/lazy-popover";
import { LESSONS } from "@/content/lessons";
import { loadChecks } from "@/content/load-checks";
import { loadBuild } from "./build-place";
import { laterFiles, loadChoose, loadFile, loadLessonPage } from "./load";
import { loadOver } from "./use-over";

/** For tests that draw a page at once, as the site does after `prepare`. */
export const loadAll = () => Promise.all([loadPopover(), loadOver(), loadChoose(), loadBuild(), ...LESSONS.map((l) => loadLessonPage(l.id)), ...LESSONS.map((l) => loadChecks(l.question)), ...LESSONS.flatMap((l) => laterFiles(l.id).map(loadFile))]);
