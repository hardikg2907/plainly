import type { ReactNode } from "react";
import { CONTACT } from "./contact";

/* The parts of the two pages of small print. */

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="type-section mb-2">{title}</h2>
      <div className="prose-teach flex flex-col gap-3">{children}</div>
    </section>
  );
}

export const Items = ({ children }: { children: ReactNode }) => <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-muted-foreground">{children}</ul>;

export const Contact = () => (CONTACT ? <a href={`mailto:${CONTACT}`} className="font-medium text-primary-ink underline underline-offset-4 wrap-anywhere">{CONTACT}</a> : <>the owner of this copy of the site</>);
