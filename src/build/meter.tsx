/** One short bar for each must-have. */
export function Meter({ done, of }: { done: number; of: number }) {
  return (
    <div>
      <p className="type-label text-muted-foreground">{done === 0 ? `${of} must-haves` : done === of ? `All ${of} must-haves done` : `${done} of ${of} must-haves done`}</p>
      <div aria-hidden="true" className="mt-2 flex max-w-60 gap-1">
        {Array.from({ length: of }, (_, i) => <span key={i} className={`h-[0.3125rem] flex-1 rounded-full ${i < done ? "bg-ring" : "bg-track"}`} />)}
      </div>
    </div>
  );
}
