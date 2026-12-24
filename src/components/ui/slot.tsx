import { cloneElement, isValidElement, type ReactNode, type SyntheticEvent } from "react";
import { cn } from "@/lib/utils";

type Props = Record<string, unknown>;
type Handler = (e: SyntheticEvent) => void;

/** Gives its props to its one child, so a link can look like a button. The child's own props win, and handlers of both run. */
export function Slot({ children, ...props }: { children?: ReactNode } & Props) {
  if (!isValidElement<Props>(children)) return null;
  const own = children.props;
  const next: Props = { ...props };
  for (const [key, value] of Object.entries(own)) {
    const mine = props[key];
    next[key] = /^on[A-Z]/.test(key) && typeof value === "function" && typeof mine === "function" ? (e: SyntheticEvent) => { (value as Handler)(e); (mine as Handler)(e); } : value;
  }
  next.className = cn(props.className as string, own.className as string);
  return cloneElement(children, next);
}
