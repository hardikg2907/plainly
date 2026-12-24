import { type ClassValue, clsx } from "clsx";
import { createTailwindMerge, validators } from "tailwind-merge";

/**
 * The full table of tailwind-merge is a tenth of the first page's JavaScript. This one has the classes that a component's
 * caller changes here. utils.test.ts compares it with the full table for every class in the source.
 */
const any = () => true;
const { isArbitraryLength, isArbitraryVariableLength, isNumber } = validators;
const length = [isNumber, isArbitraryLength, isArbitraryVariableLength];
const one = (...names: string[]) => Object.fromEntries(names.map((n) => [n, [{ [n]: [any] }]]));
const merge = createTailwindMerge(() => ({
  cacheSize: 500,
  theme: {},
  classGroups: {
    ...one("p", "px", "py", "pt", "pr", "pb", "pl", "m", "mx", "my", "mt", "mr", "mb", "ml", "gap", "gap-x", "gap-y", "size", "w", "h", "min-w", "max-w", "min-h", "max-h", "top", "right", "bottom", "left", "z", "translate-x", "translate-y", "opacity", "animate", "leading", "bg", "scale", "duration", "cursor", "fill", "line-clamp", "ease", "inset", "inset-x", "inset-y", "underline-offset", "place-items", "origin", "rounded-t", "rounded-b", "rounded-l", "rounded-r", "rounded-tl", "rounded-tr", "rounded-bl", "rounded-br"),
    display: ["block", "inline-block", "inline", "flex", "inline-flex", "grid", "inline-grid", "table", "contents", "hidden"],
    position: ["static", "fixed", "absolute", "relative", "sticky"],
    sr: ["sr-only"],
    "font-size": [{ text: ["xs", "sm", "base", "lg", "xl", ...length] }],
    "text-align": [{ text: ["left", "center", "right", "start", "end"] }],
    "text-wrap": [{ text: ["balance", "pretty", "nowrap", "wrap"] }],
    "text-color": [{ text: [any] }],
    "font-family": [{ font: ["sans", "serif", "mono"] }],
    "font-weight": [{ font: [any] }],
    "border-collapse": [{ border: ["collapse", "separate"] }],
    outline: ["outline-none", "outline-hidden"],
    "border-style": [{ border: ["solid", "dashed", "none"] }],
    "border-w": [{ border: ["", ...length] }],
    "border-w-x": [{ "border-x": ["", ...length] }],
    "border-w-y": [{ "border-y": ["", ...length] }],
    "border-w-t": [{ "border-t": ["", ...length] }],
    "border-w-b": [{ "border-b": ["", ...length] }],
    "border-w-l": [{ "border-l": ["", ...length] }],
    "border-w-r": [{ "border-r": ["", ...length] }],
    "border-color-t": [{ "border-t": [any] }],
    "border-color-b": [{ "border-b": [any] }],
    "border-color-l": [{ "border-l": [any] }],
    "border-color": [{ border: [any] }],
    "overflow-x": [{ "overflow-x": [any] }],
    "overflow-y": [{ "overflow-y": [any] }],
    overflow: [{ overflow: [any] }],
    rounded: [{ rounded: ["", any] }],
    ...Object.fromEntries(["shadow", "transition", "grow"].map((n) => [n, [{ [n]: ["", any] }]])),
    truncate: ["truncate"],
    break: [{ break: ["normal", "all", "keep"] }],
    wrap: ["break-words"],
    whitespace: [{ whitespace: [any] }],
    "flex-direction": [{ flex: ["row", "col", "row-reverse", "col-reverse"] }],
    "flex-wrap": [{ flex: ["wrap", "nowrap"] }],
    flex: [{ flex: [any] }],
    shrink: [{ shrink: ["", any] }],
    "align-items": [{ items: [any] }],
    "align-self": [{ self: [any] }],
    "justify-content": [{ justify: [any] }],
    "place-content": [{ "place-content": [any] }],
    "grid-cols": [{ "grid-cols": [any] }],
  },
  conflictingClassGroups: {
    p: ["px", "py", "pt", "pr", "pb", "pl"], px: ["pr", "pl"], py: ["pt", "pb"],
    m: ["mx", "my", "mt", "mr", "mb", "ml"], mx: ["mr", "ml"], my: ["mt", "mb"],
    gap: ["gap-x", "gap-y"], size: ["w", "h"], "font-size": ["leading"], flex: ["shrink", "grow"], overflow: ["overflow-x", "overflow-y"], rounded: ["rounded-t", "rounded-b", "rounded-l", "rounded-r", "rounded-tl", "rounded-tr", "rounded-bl", "rounded-br"], "line-clamp": ["display", "overflow"], truncate: ["overflow", "overflow-x", "overflow-y", "whitespace"],
    "place-content": ["justify-content"], "place-items": ["align-items"],
    inset: ["inset-x", "inset-y", "top", "right", "bottom", "left"], "inset-x": ["left", "right"], "inset-y": ["top", "bottom"],
    "border-w": ["border-w-x", "border-w-y", "border-w-t", "border-w-b", "border-w-l", "border-w-r"], "border-w-x": ["border-w-l", "border-w-r"], "border-w-y": ["border-w-t", "border-w-b"], "border-color": ["border-color-t", "border-color-b", "border-color-l"],
    sr: ["position", "size", "w", "h", "p", "px", "py", "pt", "pr", "pb", "pl", "m", "mx", "my", "mt", "mr", "mb", "ml", "overflow", "overflow-x", "overflow-y", "whitespace"],
  },
  conflictingClassGroupModifiers: { "font-size": ["leading"] },
  orderSensitiveModifiers: ["*", "**", "after", "before", "first-letter", "first-line", "placeholder", "selection"],
  postfixLookupClassGroups: [],
}));

export const cn = (...inputs: ClassValue[]) => merge(clsx(inputs));
