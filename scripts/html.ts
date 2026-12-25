/** Turns the Markdown that agents.ts writes into HTML. It reads only what that file uses, and everything else stays text. */
const text = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const inline = (s: string): string =>
  s.replace(/\\([\\`*<>[\]|_#+.)-])|`([^`]+)`|\*\*(.+?)\*\*(?!\*)|\[((?:\\.|[^\]\\])+)\]\((?:<([^>]+)>|([^)\s]+))\)|[&<>"]/g, (all, sign?: string, code?: string, bold?: string, label?: string, long?: string, short?: string) => {
    if (sign) return text(sign);
    if (code) return `<code>${text(code)}</code>`;
    if (bold) return `<strong>${inline(bold)}</strong>`;
    const url = long ?? short;
    if (!label || !url) return text(all);
    // Nothing but a page of this site or a normal web address can become a link.
    return /^(https?:\/\/|\/(?!\/))/.test(url) ? `<a href="${text(url)}"${url.startsWith("/") ? "" : ' rel="noopener noreferrer"'}>${inline(label)}</a>` : inline(label);
  });

const cells = (line: string) => line.replace(/^\| | \|$/g, "").split(/(?<!\\) \| /);

function block(lines: string[]): string {
  const first = lines[0]!;
  const heading = /^(#{1,6}) (.*)$/.exec(first);
  if (heading) return `<h${heading[1]!.length}>${inline(heading[2]!)}</h${heading[1]!.length}>`;
  if (/^>/.test(first)) return `<blockquote><p>${lines.map((l) => inline(l.replace(/^> ?/, ""))).join(" ")}</p></blockquote>`;
  if (/^- /.test(first)) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join("")}</ul>`;
  if (/^\d+\. /.test(first)) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`;
  if (/^\| /.test(first)) {
    const [head, , ...rows] = lines;
    const row = (line: string, tag: string) => `<tr>${cells(line).map((c) => `<${tag}>${inline(c)}</${tag}>`).join("")}</tr>`;
    return `<table><thead>${row(head!, "th")}</thead><tbody>${rows.map((r) => row(r, "td")).join("")}</tbody></table>`;
  }
  return `<p>${lines.map(inline).join(" ")}</p>`;
}

export function toHtml(markdown: string): string {
  const out: string[] = [];
  let open: string[] = [], fence: { mark: string; lines: string[] } | null = null;
  const close = () => { if (open.length) out.push(block(open)); open = []; };
  for (const line of markdown.split("\n")) {
    if (fence) {
      if (line === fence.mark) { out.push(`<pre><code>${text(fence.lines.join("\n"))}</code></pre>`); fence = null; }
      else fence.lines.push(line);
    } else if (/^`{3,}/.test(line)) { close(); fence = { mark: /^`+/.exec(line)![0], lines: [] }; }
    else if (line.trim()) open.push(line);
    else close();
  }
  close();
  return out.join("\n");
}
