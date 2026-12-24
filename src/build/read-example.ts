export type Example =
  | { kind: "terminal"; runs: { command: string; output: string[] }[] }
  | { kind: "report"; head: string[]; rows: string[][]; notes: { name: string; text: string }[] }
  | { kind: "list"; title: string; items: string[] };

const cells = (line: string) => line.trim().split(/\s{2,}/);

/** Reads the plain text of an example, so it can look like the thing that the project becomes. */
export function readExample(text: string): Example {
  const lines = text.split("\n");
  if (lines[0]?.startsWith("$ ")) {
    const runs: { command: string; output: string[] }[] = [];
    for (const line of lines) {
      if (line.startsWith("$ ")) runs.push({ command: line.slice(2), output: [] });
      else if (line.trim()) runs.at(-1)!.output.push(line);
    }
    return { kind: "terminal", runs };
  }
  const gap = lines.indexOf("");
  if (gap > 1) {
    const [head, ...rows] = lines.slice(0, gap).map(cells);
    const notes = lines.slice(gap + 1).filter(Boolean).map((l) => { const at = l.indexOf(":"); return { name: l.slice(0, at), text: l.slice(at + 1).trim() }; });
    return { kind: "report", head: head!, rows, notes };
  }
  return { kind: "list", title: lines[0] ?? "", items: lines.slice(1).map((l) => l.trim()).filter(Boolean) };
}
