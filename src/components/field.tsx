import type { ReactNode } from "react";

/** The width and the edges that every part of a page shares. */
export const EDGES = "mx-auto w-full max-w-[77.5rem] px-5 min-[900px]:px-10";

/** The blue panel at the top of a main page: the next step, a planned chapter, or the progress of the reader. */
export const Field = ({ children }: { children: ReactNode }) => <div className="on-hero overflow-hidden rounded-2xl bg-hero px-5 py-6 text-hero-foreground min-[700px]:px-9 min-[700px]:py-8">{children}</div>;
