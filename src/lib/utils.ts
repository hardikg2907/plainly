import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** The animations of index.css. Without their names, two of them stay on one element and the wrong one can win. */
const twMerge = extendTailwindMerge({ extend: { theme: { animate: ["fade", "fade-out", "pop-in", "pop-out", "drop-in", "rise-out", "slide-in", "slide-out"] } } });
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
