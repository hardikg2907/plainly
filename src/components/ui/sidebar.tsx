import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

/** The parts of the side menu. The frame puts them in the page on a wide screen and in a sheet on a narrow one. */
function Sidebar({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar" className={cn("flex h-full min-h-0 flex-col bg-sidebar px-3.5 pt-[1.375rem] pb-3", className)} {...props} />
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-header" className={cn("flex items-center px-2.5 pb-[1.125rem]", className)} {...props} />
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-content" className={cn("-mx-3.5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-4", className)} {...props} />
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-footer" className={cn("flex items-center border-t pt-2 pl-2.5", className)} {...props} />
}

function SidebarGroupLabel({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="sidebar-group-label" className={cn("type-small px-2.5 pt-[1.625rem] pb-2 font-semibold text-muted-foreground", className)} {...props} />
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="sidebar-menu" className={cn("flex flex-col", className)} {...props} />
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="sidebar-menu-item" className={cn("relative", className)} {...props} />
}

const sidebarMenuButtonVariants = cva(
  "flex w-full items-center gap-3 rounded-lg border border-transparent px-2.5 text-left text-muted-foreground transition-colors duration-150 hover:bg-foreground/5 hover:text-foreground [&_svg]:shrink-0",
  {
    variants: {
      size: {
        default: "min-h-[2.8125rem] py-2.5 text-[1rem] font-medium [&_svg]:size-[1.1875rem]",
        sm: "min-h-[2.3125rem] py-1.5 text-[0.9375rem] leading-snug [&_svg]:size-5",
      },
      isActive: { true: "text-foreground font-semibold", false: "" },
    },
    compoundVariants: [{ size: "default", isActive: true, className: "border-border bg-popover hover:bg-popover" }],
    defaultVariants: { size: "default", isActive: false },
  }
)

function SidebarMenuButton({ asChild = false, isActive = false, size = "default", className, ...props }:
  React.ComponentProps<"button"> & VariantProps<typeof sidebarMenuButtonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button"
  return <Comp data-slot="sidebar-menu-button" data-active={isActive} className={cn(sidebarMenuButtonVariants({ size, isActive }), className)} {...props} />
}

function SidebarMenuBadge({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="sidebar-menu-badge" className={cn("ml-auto rounded-full bg-primary px-2 text-sm leading-5 font-semibold text-primary-foreground", className)} {...props} />
}

export { Sidebar, SidebarContent, SidebarFooter, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem }
