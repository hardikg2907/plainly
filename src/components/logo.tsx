/** One point that opens into two paths. `scripts/draw_images.mjs` draws the same sign for the icon files. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className={className}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <circle cx="10" cy="16" r="4" className="fill-primary-foreground" />
      <path d="M14 16h5M19 16c3 0 3-6 6-6M19 16c3 0 3 6 6 6" strokeWidth="2.4" strokeLinecap="round" className="stroke-primary-foreground" />
    </svg>
  );
}
