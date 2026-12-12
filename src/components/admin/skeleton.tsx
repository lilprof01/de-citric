import { cn } from "@/lib/utils";

/** Animated placeholder for first loads (no blocking spinners). */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-surface-2/70", className)} />;
}
