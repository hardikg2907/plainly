import type { ComponentProps, MouseEvent } from "react";
import { go } from "@/lib/router";
import { preload } from "@/routes";

/** A new tab, a download or a copied address stays the browser's work. */
const plainClick = (e: MouseEvent) => e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && !e.defaultPrevented;

/** A link to a page of this site. It fetches the page's code when the reader points at it, focuses it or touches it. */
export function Link({ to, onMouseEnter, onFocus, onTouchStart, onClick, ...props }: ComponentProps<"a"> & { to: string }) {
  return (
    <a
      href={to}
      onMouseEnter={(e) => { preload(to); onMouseEnter?.(e); }}
      onFocus={(e) => { preload(to); onFocus?.(e); }}
      onTouchStart={(e) => { preload(to); onTouchStart?.(e); }}
      onClick={(e) => { onClick?.(e); if (plainClick(e)) { e.preventDefault(); go(to); } }}
      {...props}
    />
  );
}
