import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DRILL_LIST as DRILLS } from "@/content/outline";
import { SECTIONS, sectionOfId } from "@/drills/logic";
import { keysOf } from "@/lib/keys";
import { isWide } from "@/lib/media";
import { inLesson } from "@/lib/router";
import type { PanelProps } from "./panels";

interface Group { name: string; keys: { keys: string[]; text: string }[] }
const key = (text: string, ...keys: string[]) => ({ keys, text });

/** Only the keys that work here. A finished lesson has no steps, so the page itself says what is open. */
export function keysFor(path: string, open: { steps: boolean; wide: boolean; code?: boolean; answers?: boolean }): Group[] {
  const [, page, id] = path.split("/");
  const groups: Group[] = [];
  const below = page === "check" || ((page === "drills" || page === "build") && id);
  if (page === "lesson") {
    groups.push({ name: "In this lesson", keys: [
      ...(open.steps ? [key("Go on", "Enter"), key("Choose an answer", "1", "to", "4"), key("Go back", "←", "or", "Backspace"), key("Show the hint of a question", "H")] : []),
      ...(open.code ? [key("Run the tests, from the code", keysOf("Enter")), key("Leave the code box", "Esc", "then", "Tab")] : []),
      key("Close the lesson", "Esc"),
    ] });
  } else if (page === "follow") {
    groups.push({ name: "In this round", keys: [
      ...(open.steps ? [key("Go on", "Enter"), key("Choose a reply", "1", "to", "3"), key("Go back", "←", "or", "Backspace")] : []),
      key("Close the round", "Esc"),
    ] });
  } else if (page === "interview" && id) {
    groups.push({ name: "In this question", keys: [
      key("Compare, from the answer box", keysOf("Enter")),
      key("Go on", "Enter"),
      key("Go back to your answer", "←", "or", "Backspace"),
      key("Close the question", "Esc"),
    ] });
  } else if (below) {
    const drill = page === "drills" ? DRILLS.find((d) => d.id === id) : undefined;
    groups.push({ name: page === "check" ? "In this check" : page === "build" ? "In this project" : "In this drill", keys: [
      ...(page === "check" ? [key("Go to the cases, from the answer box", keysOf("Enter")), key("Choose an answer to a case", "1", "to", "4"), key("Go on after a case", "Enter")] : []),
      ...(drill?.kind === "numbers" ? [key("Check your number", "Enter")] : []),
      ...(open.answers ? [key("Choose an answer", "1", "to", "4"), key("Go on after an answer", "Enter")] : []),
      key(page === "check" ? "Go to the course" : `Go to ${page === "drills" ? SECTIONS[sectionOfId(id!)].name : "Practice"}`, "Esc"),
    ] });
  }
  groups.push({ name: "Everywhere", keys: [
    key("Search lessons and actions", keysOf("K")),
    ...(open.wide && path !== "/" && !inLesson(path) ? [key("Open or close the side menu", keysOf("B"))] : []),
    key("Turn sounds on or off", "M"),
    key("Show this list", "?"),
    key("Close a dialog or a small window", "Esc"),
  ] });
  return groups;
}

export default function Keys({ path, open, onOpenChange, onClosed }: PanelProps) {
  const groups = keysFor(path, { steps: document.querySelector(".lesson-foot") !== null, wide: isWide(), code: document.querySelector("[data-keeps-escape]") !== null, answers: document.querySelector("[data-number-keys]") !== null });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={onClosed} className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto sm:max-w-[35rem]">
        <DialogTitle>Keys</DialogTitle>
        <DialogDescription className="sr-only">The keys that work on this page.</DialogDescription>
        {groups.map((g) => (
          <section key={g.name} aria-label={g.name}>
            <h3 className="type-label mb-1 font-semibold text-muted-foreground">{g.name}</h3>
            <dl className="divide-y border-y">
              {g.keys.map((k) => (
                <div key={k.text} className="flex items-center justify-between gap-6 py-2.5">
                  <dt>{k.text}</dt>
                  <dd className="type-label flex shrink-0 items-center gap-1.5 text-muted-foreground">
                    {k.keys.map((x) => (/^(to|or|then)$/.test(x) ? <span key={x}>{x}</span> : <kbd key={x} className="min-w-7 rounded border border-control-border px-1.5 py-0.5 text-center font-sans font-medium text-foreground">{x}</kbd>))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  );
}
