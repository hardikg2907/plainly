import type { ComponentProps } from "react";
import { preload } from "@/routes";

/** A link to a page of this site. It fetches the page's code on hover and focus. */
export function Link({ to, onMouseEnter, onFocus, ...props }: ComponentProps<"a"> & { to: string }) {
  return (
    <a
      href={`#${to}`}
      onMouseEnter={(e) => { preload(to); onMouseEnter?.(e); }}
      onFocus={(e) => { preload(to); onFocus?.(e); }}
      {...props}
    />
  );
}
