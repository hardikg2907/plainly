import { BookAIcon, ChartLineIcon, CircleCheckIcon, CircleDashedIcon, FlameIcon, type LucideIcon, MapIcon, MessageSquareIcon, TargetIcon } from "lucide-react";
import { Link } from "@/components/link";
import { Ring } from "@/components/ring";
import { ThemeButton } from "@/components/theme-button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { CHAPTER_LIST as CHAPTERS } from "@/content/outline";
import { streak, useProgress } from "@/lib/store";
import { chapterCount, count, currentChapter, drillsReady } from "@/progress/logic";
import { SettingsButton } from "./settings-button";

const PAGES: { to: string; name: string; icon: LucideIcon; also: string[] }[] = [
  { to: "/", name: "Course", icon: MapIcon, also: ["/chapter"] },
  { to: "/practice", name: "Practice", icon: TargetIcon, also: ["/drills", "/build"] },
  { to: "/words", name: "Words", icon: BookAIcon, also: [] },
  { to: "/progress", name: "Progress", icon: ChartLineIcon, also: ["/readiness", "/check"] },
];

export const Name = () => (
  <Link to="/" className="flex items-center gap-2.5 rounded-lg text-[1.3125rem] leading-[1.4] font-bold tracking-[-0.02em]">
    <span aria-hidden="true" className="grid size-6 place-items-center rounded-[0.375rem] bg-primary text-primary-foreground"><MessageSquareIcon className="size-3.5" strokeWidth={2.6} /></span>
    Plainly
  </Link>
);

function ChapterSign({ ready, done, of }: { ready: boolean; done: number; of: number }) {
  if (!ready || done === 0) return <CircleDashedIcon aria-hidden="true" strokeWidth={1.6} />;
  return done === of ? <CircleCheckIcon aria-hidden="true" className="text-good" /> : <Ring value={done / of} />;
}

/** Everything in the side menu. It stands in the page on a wide screen and in the drawer on a narrow one. */
export function SideMenu({ path }: { path: string }) {
  const p = useProgress();
  const ready = drillsReady(p).length, days = streak(p);
  const open = /^\/chapter\/([a-z0-9-]+)/.exec(path)?.[1] ?? currentChapter(p).id;
  return (
    <Sidebar>
      <SidebarHeader><Name /></SidebarHeader>
      <SidebarContent>
        <nav aria-label="Main">
          <SidebarMenu>
            {PAGES.map(({ to, name, icon: Icon, also }) => {
              const here = path === to || also.some((a) => path === a || path.startsWith(`${a}/`)) || (to !== "/" && path.startsWith(`${to}/`));
              return (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton asChild isActive={here}>
                    <Link to={to} aria-current={here ? "page" : undefined}>
                      <Icon aria-hidden="true" />{name}
                      {to === "/practice" && ready > 0 ? <SidebarMenuBadge>{ready}<span className="sr-only"> {ready === 1 ? "drill" : "drills"} ready</span></SidebarMenuBadge> : null}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </nav>
        <nav aria-labelledby="chapters">
          <SidebarGroupLabel id="chapters">Chapters</SidebarGroupLabel>
          <SidebarMenu>
            {CHAPTERS.map((c) => {
              const { done, of } = chapterCount(p, c.id);
              return (
                <SidebarMenuItem key={c.id}>
                  <SidebarMenuButton asChild size="sm" isActive={c.id === open}>
                    <Link to={`/chapter/${c.id}`} aria-current={path === `/chapter/${c.id}` ? "page" : undefined} {...(c.ready ? {} : { "data-tip": "Planned", "data-tip-side": "right" })}>
                      <ChapterSign ready={c.ready} done={done} of={of} />
                      {c.title}
                      {c.ready ? <span className="type-small ml-auto font-medium text-muted-foreground"><span aria-hidden="true">{done}/{of}</span><span className="sr-only">, {done} of {count(of, "lesson")} finished</span></span> : <span className="sr-only">, planned</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <p data-tip="Study days in a row" data-tip-side="top" className="type-label mr-auto flex items-center gap-2.5 text-muted-foreground">
          <FlameIcon aria-hidden="true" className="size-[1.1875rem]" />
          <span><b className="font-semibold text-foreground">{count(days, "day")}</b><span className="sr-only"> of study in a row</span></span>
        </p>
        <ThemeButton />
        <SettingsButton />
      </SidebarFooter>
    </Sidebar>
  );
}
