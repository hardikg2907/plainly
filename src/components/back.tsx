import { ArrowLeftIcon } from "lucide-react";
import { Link } from "@/components/link";
import { useEscape } from "@/lib/escape";
import { go } from "@/lib/router";

export interface BackTo { to: string; name: string }

/** The way out of a page below a main page. Escape does the same. */
export function BackLink({ to, name }: BackTo) {
  useEscape(() => go(to));
  return (
    <Link to={to} aria-keyshortcuts="Escape" className="type-label -mt-1 mb-2 -ml-1.5 inline-flex min-h-8 items-center gap-1.5 rounded-md px-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground">
      <ArrowLeftIcon aria-hidden="true" className="size-4" />{name}
    </Link>
  );
}
