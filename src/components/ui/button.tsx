import type { ComponentProps } from "react";
import { Slot } from "@/components/ui/slot";
import { cn } from "@/lib/utils";

const BASE = "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0";
const VARIANTS = {
  default: "bg-primary text-primary-foreground hover:bg-primary/85 active:bg-primary/75",
  outline: "border-[1.5px] border-foreground hover:bg-accent active:bg-foreground/15",
  ghost: "text-muted-foreground hover:bg-accent hover:text-foreground active:bg-foreground/15",
  link: "text-muted-foreground underline underline-offset-4 hover:text-foreground",
};
const SIZES = {
  default: "min-h-11 px-5 py-2 text-[15px]",
  sm: "min-h-9 px-3.5 py-1 text-[14px]",
  icon: "size-10",
  bare: "py-1 text-[14px]",
};

interface Props extends ComponentProps<"button"> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  /** The one child, such as a link, takes the look of the button. */
  asChild?: boolean;
}

export function Button({ className, variant = "default", size = "default", asChild = false, type, ...props }: Props) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="button" type={asChild ? type : (type ?? "button")} className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}
