import type { ComponentProps } from "react";
import { preload } from "@/routes";

/** A link to a page of this site. It fetches the page's code when the reader points at it, focuses it or touches it. */
export function Link({ to, onMouseEnter, onFocus, onTouchStart, ...props }: ComponentProps<"a"> & { to: string }) {
  return (
    <a
      href={`#${to}`}
      onMouseEnter={(e) => { preload(to); onMouseEnter?.(e); }}
      onFocus={(e) => { preload(to); onFocus?.(e); }}
      onTouchStart={(e) => { preload(to); onTouchStart?.(e); }}
      {...props}
    />
  );
}
