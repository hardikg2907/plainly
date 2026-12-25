import { loadPopover } from "@/components/lazy-popover";
import { LESSONS } from "@/content/lessons";
import { loadLessonPage } from "./load";

/** For tests that draw a page at once, as the site does after `prepare`. */
export const loadAll = () => Promise.all([loadPopover(), ...LESSONS.map((l) => loadLessonPage(l.id))]);
