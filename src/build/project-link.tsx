import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notice";
import { MAX_LINK, readLink } from "@/lib/project-link";
import { saveFailed, useSelect } from "@/lib/store";
import { saveLink } from "./links";

/** The address that the reader typed, or what is wrong with it. */
function check(typed: string): { link: string } | { fault: string } {
  const text = typed.trim();
  if (/^http:/i.test(text)) return { fault: "The link must start with https://." };
  let link: string;
  try {
    link = new URL(text.includes("://") ? text : `https://${text}`).href;
  } catch {
    link = "";
  }
  if (link.length > MAX_LINK) return { fault: `This link is too long. Use one with up to ${MAX_LINK} characters.` };
  return readLink(link) ? { link } : { fault: "This is not a web address. Copy the whole address from your browser." };
}

/** One link to the work of the reader. The site only shows it, and loads nothing from it. */
export function ProjectLink({ project }: { project: string }) {
  const saved = useSelect((p) => p.links[project]);
  const [typed, setTyped] = useState<string | null>(null);
  const [fault, setFault] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();

  // The control that was pressed goes away.
  const done = (fault = "") => { setTyped(null); setFault(fault); heading.current?.focus({ preventScroll: true }); };
  const put = (link: string | null, said: string, undo?: () => void) => {
    saveLink(project, link);
    if (!saveFailed) notify(said, undo);
    done(saveFailed ? `Your browser did not save this ${link ? "link" : "change"}.` : "");
  };
  const save = () => {
    const read = check(typed ?? "");
    if ("fault" in read) { setFault(read.fault); document.getElementById(id)?.focus(); return; }
    put(read.link, "Link saved.");
  };

  return (
    <section aria-labelledby={`${id}-name`} className="max-w-2xl">
      <h2 ref={heading} id={`${id}-name`} tabIndex={-1} className="type-section">Your project</h2>
      {saved && typed === null ? (
        <>
          <p className="mt-1 text-[1.0625rem] wrap-anywhere">{saved.slice("https://".length)}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild variant="outline"><a href={saved} target="_blank" rel="noopener noreferrer" aria-label="Open your project (new tab)">Open</a></Button>
            <Button variant="ghost" aria-label="Change the link" onClick={() => setTyped(saved)}>Change</Button>
            <Button variant="ghost" className="hover:text-bad" aria-label="Remove the link" onClick={() => put(null, "Link removed.", () => saveLink(project, saved))}>Remove</Button>
          </div>
        </>
      ) : (
        <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
          <p className="mt-1 text-muted-foreground">Paste a link to your work, such as its repo. It also shows on your Progress page.</p>
          <label htmlFor={id} className="mt-4 mb-2 block type-row">Link to your project</label>
          <div className="flex flex-wrap gap-3">
            <input id={id} type="url" className="field min-w-0 flex-[1_1_18rem]" placeholder="https://github.com/you/your-project" autoComplete="off" spellCheck={false} autoFocus={saved !== undefined} aria-invalid={fault !== ""} aria-describedby={fault ? `${id}-fault` : undefined}
              // Escape closes the change of a link, and only then leaves the page.
              data-keeps-escape={typed !== null || undefined} onKeyDown={(e) => { if (e.key === "Escape" && typed !== null) done(); }} value={typed ?? ""} onChange={(e) => { setTyped(e.target.value); setFault(""); }} />
            <Button type="submit" variant="outline">Save link</Button>
            {saved ? <Button variant="ghost" onClick={() => done()}>Cancel</Button> : null}
          </div>
        </form>
      )}
      {fault ? <p id={`${id}-fault`} role="alert" className="mt-2 type-label text-bad">{fault}</p> : null}
    </section>
  );
}
