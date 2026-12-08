import { setColorMode, useColorMode } from "@/lib/theme";
import { cn } from "@/lib/cn";

export function ThemeToggle({ className }: { className?: string }) {
  const night = useColorMode() === "dark";
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center gap-2 rounded-md border border-border bg-panel px-2.5 py-1.5 font-mono text-[11px] text-foreground transition hover:border-primary/50 hover:text-primary",
        className,
      )}
      aria-pressed={night}
      aria-label={night ? "Switch to day theme" : "Switch to night mode"}
      onClick={() => setColorMode(night ? "light" : "dark")}
    >
      <span
        className={cn("h-2 w-2 rounded-full", night ? "bg-primary shadow-[0_0_8px_hsl(var(--primary))]" : "bg-amber-400")}
        aria-hidden
      />
      {night ? "night" : "day"}
    </button>
  );
}
