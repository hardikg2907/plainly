import { PlayIcon } from "lucide-react";
import { EDGES } from "@/components/field";
import { Link } from "@/components/link";
import { SearchButton } from "@/components/search-dialog";
import { ThemeButton } from "@/components/theme-button";
import { Button } from "@/components/ui/button";
import { lineOf } from "@/content/lines";
import { Name } from "@/frame/side-menu";
import { Answers } from "@/home/answers";
import { FIRST } from "@/home/stairs.data";
import { Stairs } from "@/home/stairs";
import { Steps } from "@/home/steps";
import { LOGIN } from "@/lib/login";
import { useProgress } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";
import { isNew, lessonsLeft } from "@/progress/logic";
import "@/home/home.css";

const PAGES = [["/course", "Course"], ["/practice", "Practice"], ["/interview", "Interview"], ["/words", "Words"]] as const;

/** The front door, the same for everyone. Only the button and the finished lessons know the reader. */
export default function Home() {
  useTitle("Plainly");
  const p = useProgress(), next = lessonsLeft(p)[0], fresh = isNew(p);
  const to = fresh ? `/lesson/${FIRST.id}` : next ? `/lesson/${next.id}` : "/course";
  return (
    <main className="home">
      <div className="on-hero bg-hero text-hero-foreground">
        <div className={cn(EDGES, "pb-9")}>
          {/* On a narrow screen the top bar of the site has all of this. */}
          <div className="flex h-19 items-center gap-8 max-[899px]:hidden">
            <Name />
            <nav aria-label="Main" className="flex flex-1 gap-1">{PAGES.map(([to, name]) => <Link key={to} to={to} className="press rounded-lg px-3 py-2 text-[1.0625rem] font-medium text-hero-muted transition-colors hover:text-hero-foreground">{name}</Link>)}</nav>
            <div className="-mr-2 flex gap-1"><SearchButton className="hover:bg-white/14" /><ThemeButton className="hover:bg-white/14" /></div>
          </div>
          <div className="grid items-end gap-x-14 gap-y-5 pt-9 min-[1100px]:grid-cols-[minmax(0,1fr)_25rem]">
            <h1 tabIndex={-1} className="type-pitch max-w-[44rem] text-balance max-[699px]:text-[2.75rem]">Learn how AI apps work, then build one</h1>
            <div>
              <p className="text-[1.25rem] leading-[1.45] text-pretty text-hero-muted">A free course for developers who are new to AI. Each layer in this picture is one lesson.</p>
              <Button asChild variant="hero" size="lg" className="mt-5"><Link to={to} data-yours=""><PlayIcon aria-hidden="true" strokeWidth={2.4} className="fill-current" />{fresh ? "Start the first lesson" : next ? `Continue with ${lineOf(next.id).title}` : "Open the course"}</Link></Button>
            </div>
          </div>
          <Stairs p={p} />
        </div>
      </div>
      <section aria-labelledby="how" className={cn(EDGES, "py-20 min-[900px]:py-28")}>
        <h2 id="how" className="type-step">How a lesson works</h2>
        <Steps />
      </section>
      <section aria-labelledby="why" className="on-hero bg-hero text-hero-foreground">
        <div className={cn(EDGES, "grid items-center gap-x-20 gap-y-10 py-16 min-[900px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[900px]:py-24")}>
          <div>
            <h2 id="why" className="type-step text-balance">Why does an AI app give a wrong answer?</h2>
            <p className="mt-5 text-[1.25rem] leading-[1.45] text-pretty text-hero-muted">Often it has never seen your page. Turn on the switch and see what changes. In the first chapter, you build this yourself.</p>
          </div>
          <Answers />
        </div>
      </section>
      <footer className={cn(EDGES, "py-10 text-muted-foreground")}>
        {LOGIN ? (
          <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <span>Plainly is free. You need no account.</span>
            <Link to="/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy</Link>
            <Link to="/terms" className="underline underline-offset-4 hover:text-foreground">Terms</Link>
          </p>
        ) : "Plainly is free, with no account. Your progress stays in your browser."}
      </footer>
    </main>
  );
}
