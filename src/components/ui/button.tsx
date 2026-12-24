import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/85 active:bg-primary/75",
        outline: "border-[1.5px] border-foreground hover:bg-accent active:bg-foreground/15",
        ghost: "text-muted-foreground hover:bg-accent hover:text-foreground active:bg-foreground/15",
        link: "text-muted-foreground underline underline-offset-4 hover:text-foreground",
      },
      size: {
        default: "min-h-11 px-5 py-2 text-[15px]",
        sm: "min-h-9 px-3.5 py-1 text-[14px]",
        icon: "size-10",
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
