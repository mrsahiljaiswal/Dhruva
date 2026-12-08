const cells = 16;

export function Meter({ done, total, onDark = false }: { done: number; total: number; onDark?: boolean }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const filled = Math.round((pct / 100) * cells);
  return (
    <div>
      <div className={onDark ? "flex items-center justify-between gap-3 font-mono text-xs text-white/80" : "flex items-center justify-between gap-3 font-mono text-xs"}>
        <span>
          {done}/{total} done
        </span>
        <span className={onDark ? "text-emerald-300" : "text-primary"}>{pct}%</span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {Array.from({ length: cells }, (_, index) => (
          <span
            key={index}
            className={
              index < filled
                ? onDark
                  ? "h-2 flex-1 rounded-[2px] bg-emerald-400"
                  : "h-2 flex-1 rounded-[2px] bg-primary"
                : onDark
                  ? "h-2 flex-1 rounded-[2px] bg-white/10"
                  : "h-2 flex-1 rounded-[2px] bg-foreground/10"
            }
          />
        ))}
      </div>
    </div>
  );
}
