import { loadPopover } from "@/components/lazy-popover";
import { LESSONS } from "@/content/lessons";
import { loadChoose, loadLessonPage } from "./load";
import { loadOver } from "./use-over";

/** For tests that draw a page at once, as the site does after `prepare`. */
export const loadAll = () => Promise.all([loadPopover(), loadOver(), loadChoose(), ...LESSONS.map((l) => loadLessonPage(l.id))]);
