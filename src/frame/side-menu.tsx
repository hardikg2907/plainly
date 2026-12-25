import { BookAIcon, ChartLineIcon, CircleCheckIcon, CircleDashedIcon, FlameIcon, type LucideIcon, MapIcon, MessagesSquareIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, TargetIcon } from "lucide-react";
import { useState } from "react";
import { flushSync } from "react-dom";
import { IconButton } from "@/components/icon-button";
import { Link } from "@/components/link";
import { Logo } from "@/components/logo";
import { Ring } from "@/components/ring";
import { SearchButton, SearchField } from "@/components/search-dialog";
import { ThemeButton } from "@/components/theme-button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { CHAPTER_LIST as CHAPTERS } from "@/content/outline";
import { countOf } from "@/drills/filter";
import { SECTIONS, sectionOfId } from "@/drills/logic";
import { keysOf } from "@/lib/keys";
import { dayKey } from "@/lib/dates";
import { type Progress, useProgress } from "@/lib/store";
import { runs } from "@/lib/streak";
import { cn } from "@/lib/utils";
import { chapterCount, count, currentChapter } from "@/progress/logic";
import { freshLesson, useSeen } from "@/progress/seen";
import { toggleMenu } from "./menu";
import { SettingsButton } from "./settings-button";

const PAGES: { to: string; name: string; icon: LucideIcon; also: string[] }[] = [
  { to: "/", name: "Course", icon: MapIcon, also: ["/chapter", "/check"] },
  { to: "/practice", name: "Practice", icon: TargetIcon, also: ["/drills", "/build"] },
  { to: "/interview", name: "Interview", icon: MessagesSquareIcon, also: [] },
  { to: "/words", name: "Words", icon: BookAIcon, also: [] },
  { to: "/progress", name: "Progress", icon: ChartLineIcon, also: ["/readiness"] },
];

export const Name = () => (
  <Link to="/" className="flex items-center gap-2.5 rounded-lg text-[1.3125rem] leading-[1.4] font-bold tracking-[-0.02em]">
    <Logo className="size-6" />
    Plainly
  </Link>
);

/** A drill for talking or design has its address under /drills, and its place in the interview section. */
const placeOf = (path: string) => { const id = /^\/drills\/([a-z0-9-]+)/.exec(path)?.[1]; return id ? SECTIONS[sectionOfId(id)].to : path; };
function isHere(path: string, { to, also }: (typeof PAGES)[number]) {
  const at = placeOf(path);
  return at === to || also.some((a) => at === a || at.startsWith(`${a}/`)) || (to !== "/" && at.startsWith(`${to}/`));
}

/** Makes the menu small or large. The other menu has its own button, and that one takes the focus. */
function SizeButton({ small }: { small: boolean }) {
  const Icon = small ? PanelLeftOpenIcon : PanelLeftCloseIcon;
  const press = () => { flushSync(toggleMenu); document.getElementById("menu-size")?.focus({ preventScroll: true }); };
  return <IconButton id="menu-size" label={small ? "Open the menu" : "Close the menu"} keys={keysOf("B")} data-tip-side={small ? "right" : "bottom"} aria-keyshortcuts="Meta+B Control+B" className="text-muted-foreground max-[899px]:hidden" onClick={press}><Icon /></IconButton>;
}

/** `fresh`: a lesson of this chapter was just finished, so the new part of the ring fills once. */
function ChapterSign({ ready, done, of, fresh }: { ready: boolean; done: number; of: number; fresh: boolean }) {
  if (!ready || done === 0) return <CircleDashedIcon aria-hidden="true" strokeWidth={1.6} />;
  return done === of ? <CircleCheckIcon aria-hidden="true" className={cn("text-good", fresh && "new-check [--wait:680ms]")} /> : <Ring value={done / of} before={fresh ? (done - 1) / of : undefined} />;
}

/** The days in a row. The flame is lit when today counts, and it opens the calendar. */
function StudyDays({ p, small }: { p: Progress; small?: boolean }) {
  const today = dayKey(), days = count(runs(p, today).now, "day"), lit = p.activeDays.includes(today);
  return (
    <Link to="/progress" data-yours="" data-study-days="" data-tip={small ? `${days} of study in a row` : "Open your study days"} data-tip-side={small ? "right" : "top"} className={cn("press type-label flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 transition-colors hover:bg-accent", small ? "size-10 justify-center px-0" : "mr-auto -ml-2.5")}>
      <FlameIcon aria-hidden="true" className={cn("size-[1.1875rem] shrink-0", lit ? "fill-flame text-flame" : "text-muted-foreground")} />
      <b className={cn("font-semibold", small && "sr-only")}>{days}</b><span className="sr-only"> of study in a row{lit ? ", with today" : ""}. Open the calendar.</span>
    </Link>
  );
}

/** Everything in the side menu. It stands in the page on a wide screen and in the drawer on a narrow one. */
export function SideMenu({ path }: { path: string }) {
  const p = useProgress();
  const ready = countOf(p, "ready");
  // Only next to the course page, which shows the check mark and the count first.
  const [course] = useState(() => isHere(path, PAGES[0]!)), fresh = freshLesson(p, useSeen());
  const open = /^\/chapter\/([a-z0-9-]+)/.exec(path)?.[1] ?? currentChapter(p).id;
  return (
    <Sidebar>
      <SidebarHeader className="justify-between pr-0"><Name /><SizeButton small={false} /></SidebarHeader>
      {/* On a narrow screen the top bar has the search. */}
      <SearchField className="mb-4 max-[899px]:hidden" />
      <SidebarContent>
        <nav aria-label="Main">
          <SidebarMenu>
            {PAGES.map((page) => {
              const { to, name, icon: Icon } = page, here = isHere(path, page);
              return (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton asChild isActive={here} className="press">
                    <Link to={to} aria-current={here ? "page" : undefined}>
                      <Icon aria-hidden="true" />{name}
                      {to === "/practice" && ready > 0 ? <SidebarMenuBadge data-yours="">{ready}<span className="sr-only"> ready for you</span></SidebarMenuBadge> : null}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </nav>
        <nav aria-labelledby="chapters">
          <SidebarGroupLabel id="chapters">Chapters</SidebarGroupLabel>
          <SidebarMenu data-yours="">
            {CHAPTERS.map((c) => {
              const { done, of } = chapterCount(p, c.id);
              return (
                <SidebarMenuItem key={c.id}>
                  <SidebarMenuButton asChild size="sm" isActive={c.id === open} className="press">
                    <Link to={`/chapter/${c.id}`} aria-current={path === `/chapter/${c.id}` ? "page" : undefined} {...(c.ready ? {} : { "data-tip": "Planned", "data-tip-side": "right" })}>
                      <ChapterSign ready={c.ready} done={done} of={of} fresh={course && fresh?.chapter === c.id} />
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
        <StudyDays p={p} />
        <ThemeButton />
        <SettingsButton />
      </SidebarFooter>
    </Sidebar>
  );
}

/** Only the signs, for a reader who wants more room. */
export function SmallMenu({ path }: { path: string }) {
  const p = useProgress(), ready = countOf(p, "ready");
  return (
    <Sidebar className="items-center px-0">
      <Link to="/" aria-label="Plainly" className="mb-3 rounded-lg p-1.5"><Logo className="size-6" /></Link>
      <SizeButton small />
      <SearchButton side="right" className="text-muted-foreground" />
      <nav aria-label="Main" className="mt-3 flex flex-1 flex-col gap-1">
        {PAGES.map((page) => {
          const { to, name, icon: Icon } = page, here = isHere(path, page);
          return (
            <SidebarMenuButton key={to} asChild isActive={here} className="press relative w-[2.875rem] justify-center px-0">
              <Link to={to} aria-label={to === "/practice" && ready ? `${name}, ${ready} ready` : name} aria-current={here ? "page" : undefined} data-tip={name} data-tip-side="right">
                <Icon aria-hidden="true" />
                {to === "/practice" && ready ? <span aria-hidden="true" data-yours="" className="absolute top-2 right-2 size-2 rounded-full bg-primary" /> : null}
              </Link>
            </SidebarMenuButton>
          );
        })}
      </nav>
      <StudyDays p={p} small />
      <ThemeButton />
      <SettingsButton />
    </Sidebar>
  );
}
