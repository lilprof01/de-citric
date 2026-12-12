import type { Category } from "@/content/site";

export function Marquee({ categories }: { categories: Category[] }) {
  const names = categories.filter((c) => c.visible).map((c) => c.name);
  const row = [...names, ...names];
  return (
    <div className="overflow-hidden border-y border-line bg-surface py-6 lg:py-8" aria-hidden>
      <div className="animate-marquee flex w-max items-center gap-10 [--marquee-duration:55s] hover:[animation-play-state:paused]">
        {[...row, ...row].map((n, i) => (
          <span key={i} className="flex items-center gap-10 whitespace-nowrap font-display text-[clamp(2rem,4vw,3.5rem)] leading-none">
            {n}
            <svg viewBox="0 0 24 24" className="size-5 text-accent" fill="currentColor">
              <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}
