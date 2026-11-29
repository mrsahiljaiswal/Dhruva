import type { ReactNode } from "react";
import { CircuitLines } from "@/components/art/code-art";

export function PageHero({
  kicker,
  title,
  description,
  actions,
  children,
}: {
  kicker: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="bg-grid-dark relative overflow-hidden rounded-3xl bg-[hsl(var(--ink))] px-6 py-7 text-white shadow-card sm:px-8">
      <CircuitLines className="pointer-events-none absolute -right-10 -top-6 w-80 text-[hsl(var(--glow)/0.15)]" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-emerald-300">{kicker}</p>
          <h1 className="mt-2 text-4xl">{title}</h1>
          {description ? <p className="mt-2 max-w-lg text-sm text-white/75">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children ? <div className="relative mt-6">{children}</div> : null}
    </header>
  );
}

export const heroButton = "bg-white text-primary hover:bg-white/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90";
export const heroGhostButton = "border-white/25 bg-white/10 text-white hover:bg-white/20";
