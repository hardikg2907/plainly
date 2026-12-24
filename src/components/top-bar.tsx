import { Link } from "@/components/link";
import { SearchDialog } from "@/components/search-dialog";
import { ThemeButton } from "@/components/theme-button";
import { cn } from "@/lib/utils";

const NAV = [["/", "Today"], ["/drills", "Drills"], ["/build", "Build"], ["/words", "Words"]] as const;

export function TopBar({ path }: { path: string }) {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-2 sm:gap-6 sm:px-5">
        <Link to="/" className="px-1 font-serif text-[19px] font-semibold max-[369px]:hidden sm:mr-2 sm:px-0">Plainly</Link>
        <nav aria-label="Main" className="flex flex-1 items-center sm:gap-2">
          {NAV.map(([to, name]) => {
            const here = to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);
            return (
              <Link key={to} to={to} aria-current={here ? "page" : undefined} className={cn("rounded-full px-1.5 py-1.5 font-medium sm:px-3", here ? "underline decoration-2 underline-offset-8" : "text-muted-foreground hover:text-foreground")}>
                {name}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center">
          <SearchDialog />
          <ThemeButton className="max-sm:size-9" />
        </div>
      </div>
    </header>
  );
}
