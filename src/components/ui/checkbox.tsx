import * as React from "react"
import { cn } from "@/lib/utils"
import { Checkbox as CheckboxPrimitive } from "radix-ui"

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "group peer relative size-5 shrink-0 cursor-pointer rounded-[0.25rem] border-[1.5px] border-control-border bg-background transition-[background-color,scale] duration-150 before:absolute before:-inset-2 not-disabled:hover:bg-accent not-disabled:active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive not-disabled:data-[state=checked]:hover:bg-primary/90 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        className
      )}
      {...props}
    >
      {/* The tick is always there and only its line moves, so a saved tick does not draw itself again on each visit. */}
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute inset-0 size-full">
        <path d="M3.5 8.5l3 3 6-7" pathLength={1} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="opacity-0 transition-[stroke-dashoffset] duration-200 ease-out [stroke-dasharray:1] [stroke-dashoffset:1] group-data-[state=checked]:opacity-100 group-data-[state=checked]:[stroke-dashoffset:0]" />
      </svg>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
