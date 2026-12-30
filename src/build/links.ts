import { get, replaceAll } from "@/lib/store";

/** Saves the link of a project. Without a link, it removes the one that is there. */
export function saveLink(id: string, link: string | null) {
  const { links: { [id]: _, ...links }, ...p } = get();
  replaceAll({ ...p, links: link ? { ...links, [id]: link } : links });
}
