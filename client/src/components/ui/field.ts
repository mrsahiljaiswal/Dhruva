export const selectClass =
  "flex h-11 w-full cursor-pointer rounded-xl border border-input bg-card px-3 py-1 text-sm shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export const textareaClass =
  "flex min-h-28 w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm leading-relaxed shadow-sm transition-colors placeholder:text-muted-foreground/70 hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export const codeAreaClass = `${textareaClass} bg-[hsl(var(--ink-deep))] font-mono text-[13px] text-emerald-200 placeholder:text-white/30 hover:border-primary/60`;
