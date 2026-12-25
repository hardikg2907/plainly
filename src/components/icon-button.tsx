import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

type Props = Omit<ComponentProps<typeof Button>, "aria-label" | "title" | "size"> & {
  /** The name for a screen reader and for the tooltip. */
  label: string;
  /** The key that does the same, as the tooltip shows it. Pass `aria-keyshortcuts` with the real key names. */
  keys?: string;
};

/** A button with only an icon. With `asChild` it gives the same look and tooltip to a link. */
export function IconButton({ label, keys, variant = "ghost", className, ...props }: Props) {
  return <Button variant={variant} size="icon" aria-label={label} data-tip={label} data-keys={keys} className={className} {...props} />;
}
