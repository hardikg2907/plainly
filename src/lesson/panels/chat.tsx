import type { Panel } from "@/content/types";
import { data, titleOf } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Label } from "./parts";

const RULE = "Use only the page below. If the page does not answer the question, say that you don’t know.";
const short = (body: string) => body.replace(/^## .*$/gm, "").replace(/\s+/g, " ").trim().slice(0, 130).trim();

export default function Chat({ q, a, tone, source, page, rule }: Extract<Panel, { p: "chat" }>) {
  return (
    <div className="flex flex-col gap-3">
      {rule ? <div className="rounded-[10px] border border-dashed border-foreground/50 px-4 py-2"><Label>Rule in the prompt</Label><p className="font-serif text-[16px]">{RULE}</p></div> : null}
      {page ? (
        <div className="rounded-[10px] border bg-card px-4 py-2">
          <Label>Page sent with the question: {titleOf[page]}</Label>
          <p className="font-serif text-[16px] text-muted-foreground">{short(data.pages.find((p) => p.id === page)!.body)}…</p>
        </div>
      ) : null}
      <div className="max-w-[85%] self-end rounded-[18px] rounded-br-sm bg-primary px-4 py-2.5 text-primary-foreground">
        <span className="sr-only">The customer asks: </span>
        <p className="font-serif text-[17px]">{q}</p>
      </div>
      {a ? (
        <div className={cn("max-w-[85%] animate-fade self-start rounded-[18px] rounded-bl-sm border px-4 py-2.5", tone === "ok" ? "border-good bg-good-soft" : tone === "bad" ? "border-bad bg-bad-soft" : "bg-card")}>
          {tone === "ok" || tone === "bad" ? <p className={cn("text-[14px] font-semibold", tone === "ok" ? "text-good" : "text-bad")}>{tone === "ok" ? "✓ Right answer" : "✕ Wrong answer"}</p> : null}
          <p className="font-serif text-[17px]">{a}</p>
        </div>
      ) : (
        <p className="self-start rounded-[18px] rounded-bl-sm border border-dashed px-4 py-2.5 text-[14px] text-muted-foreground">The answer will show here.</p>
      )}
      {source ? <Label>{source}</Label> : null}
    </div>
  );
}
