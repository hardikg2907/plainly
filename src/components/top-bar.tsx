import { Link } from "@/components/link";
import { SearchDialog } from "@/components/search-dialog";
import { cn } from "@/lib/utils";

const NAV = [["/", "Today"], ["/drills", "Drills"], ["/build", "Build"], ["/words", "Words"]] as const;

export function TopBar({ path }: { path: string }) {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-3 sm:gap-6 sm:px-5">
        <Link to="/" className="font-serif text-[19px] font-semibold sm:mr-2">Plainly</Link>
        <nav aria-label="Main" className="flex flex-1 items-center sm:gap-2">
          {NAV.map(([to, name]) => {
            const here = to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);
            return (
              <Link key={to} to={to} aria-current={here ? "page" : undefined} className={cn("rounded-full px-2 py-1.5 font-medium sm:px-3", here ? "underline decoration-2 underline-offset-8" : "text-muted-foreground hover:text-foreground")}>
                {name}
              </Link>
            );
          })}
        </nav>
        <SearchDialog />
      </div>
    </header>
  );
}
