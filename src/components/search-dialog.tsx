import { SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      setOpen((o) => !o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="Search" aria-keyshortcuts="Meta+K Control+K">
          <SearchIcon />
          <kbd className="hidden font-sans text-[14px] sm:inline">⌘K</kbd>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Search</DialogTitle>
        <DialogDescription>Search is not ready yet.</DialogDescription>
      </DialogContent>
    </Dialog>
  );
}
