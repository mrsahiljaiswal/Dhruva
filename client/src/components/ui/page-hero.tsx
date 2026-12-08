import type { ReactNode } from "react";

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
    <header className="relative overflow-hidden rounded-[28px] bg-[hsl(var(--ink))] px-6 py-8 text-white shadow-[0_24px_60px_-36px_rgba(20,16,40,0.7)] sm:px-8">
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[hsl(var(--glow)/0.35)] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">{kicker}</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
          {description ? <p className="mt-3 max-w-lg text-sm leading-6 text-white/75">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children ? <div className="relative mt-6">{children}</div> : null}
    </header>
  );
}

export const heroButton = "bg-white text-primary hover:bg-white/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90";
export const heroGhostButton = "border-white/20 bg-white/10 text-white hover:bg-white/15";
