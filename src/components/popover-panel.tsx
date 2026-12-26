import { type ComponentProps, type RefObject, useRef } from "react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";

export interface PanelProps extends Omit<ComponentProps<typeof PopoverContent>, "onInteractOutside"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The button that opened the panel. It stands outside this file, so this file does the work of Radix's own trigger. */
  button: RefObject<HTMLButtonElement | null>;
  /** The panel stands next to this instead of the button. */
  anchor?: Pick<Element, "getBoundingClientRect"> | null;
}

export default function PopoverPanel({ open, onOpenChange, button, anchor, onCloseAutoFocus, ...content }: PanelProps) {
  const outside = useRef(false);
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor virtualRef={anchor ? { current: anchor } : (button as RefObject<HTMLButtonElement>)} />
      <PopoverContent
        {...content}
        // A press on the button must not close the panel here, or its click would open it again.
        onInteractOutside={(e) => { outside.current = true; if (button.current?.contains(e.target as Node)) e.preventDefault(); }}
        onCloseAutoFocus={(e) => {
          onCloseAutoFocus?.(e);
          if (!e.defaultPrevented && !outside.current) button.current?.focus();
          outside.current = false;
          e.preventDefault();
        }}
      />
    </Popover>
  );
}
