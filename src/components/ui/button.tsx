import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.98] active:duration-75 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/85",
        /* The main button on the dark panel of the next step. */
        hero: "bg-hero-primary text-hero-foreground hover:bg-hero-primary/90 active:bg-hero-primary/85",
        outline: "border bg-background hover:border-control-border hover:bg-accent active:bg-foreground/10",
        ghost: "text-muted-foreground hover:bg-accent hover:text-foreground active:bg-foreground/10",
        link: "font-medium text-primary-ink underline underline-offset-4 hover:text-foreground",
        danger: "bg-bad text-background hover:bg-bad/90 active:bg-bad/85",
      },
      size: {
        default: "min-h-11 px-4 py-2 text-[16px]",
        lg: "min-h-[50px] gap-2.5 px-5 py-2.5 text-[17px]",
        sm: "min-h-10 px-3.5 py-1.5 text-[15px]",
        icon: "size-10 [&_svg]:size-5",
        bare: "py-1 text-[14px]",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Button({ className, variant = "default", size = "default", asChild = false, type, ...props }:
  React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button"
  return <Comp data-slot="button" type={asChild ? type : (type ?? "button")} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

export { Button, buttonVariants }
