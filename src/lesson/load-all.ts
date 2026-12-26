import { loadPopover } from "@/components/lazy-popover";
import { loadWords } from "@/components/rich-text";
import { loadQuestion } from "@/content/load-question";
import { LESSONS } from "@/content/lessons";
import { loadChecks } from "@/content/load-checks";
import { loadBuild } from "./build-place";
import { loadLessonWords } from "./lesson-words";
import { laterFiles, loadChoose, loadFile, loadLessonPage } from "./load";
import { loadOver } from "./use-over";

/** For tests that draw a page at once, as the site does after `prepare`. */
export const loadAll = () => Promise.all([loadPopover(), loadOver(), loadChoose(), loadBuild(), loadWords(), ...LESSONS.map((l) => loadQuestion(l.question)), ...LESSONS.map((l) => loadLessonWords(l.id)), ...LESSONS.map((l) => loadLessonPage(l.id)), ...LESSONS.map((l) => loadChecks(l.question)), ...LESSONS.flatMap((l) => laterFiles(l.id).map(loadFile))]);
