import type { Panel } from "@/content/types";
import { data, titleOf } from "@/lib/search";
import { Label, sections } from "./parts";

export default function PageView({ id }: Extract<Panel, { p: "page" }>) {
  return (
    <article className="rounded-[10px] border bg-card px-5 py-3">
      <Label>Help page</Label>
      <h3 className="font-serif text-[20px] font-semibold">{titleOf[id]}</h3>
      {sections(data.pages.find((p) => p.id === id)!.body).map((s) => (
        <section key={s.head} className="mt-1.5">
          <h4 className="text-[14px] font-semibold">{s.head}</h4>
          <p className="font-serif text-[16px] leading-snug whitespace-pre-line">{s.text}</p>
        </section>
      ))}
    </article>
  );
}
