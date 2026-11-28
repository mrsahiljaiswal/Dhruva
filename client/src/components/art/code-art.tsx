import { cn } from "@/lib/utils";

type Token = [text: string, tone?: "kw" | "fn" | "str" | "num" | "cm" | "op"];

const TONE: Record<NonNullable<Token[1]>, string> = {
  kw: "text-violet-300",
  fn: "text-sky-300",
  str: "text-amber-200",
  num: "text-emerald-300",
  cm: "text-white/40 italic",
  op: "text-pink-300",
};

const DAY_ONE: Token[][] = [
  [["// day_01.ts", "cm"]],
  [["const ", "kw"], ["you", undefined], [" = ", "op"], ["new ", "kw"], ["Engineer", "fn"], ["(", undefined], ['"first year"', "str"], [");", undefined]],
  [],
  [["while ", "kw"], ["(!you.", undefined], ["isConfident", "fn"], ["()) {", undefined]],
  [["  you.", undefined], ["practice", "fn"], ["(", undefined], ["30", "num"], [");  ", undefined], ["// minutes a day", "cm"]],
  [["  you.", undefined], ["askMentor", "fn"], ["();  ", undefined], ["// every question counts", "cm"]],
  [["}", undefined]],
  [],
  [["you.", undefined], ["ship", "fn"], ["(", undefined], ['"your first project"', "str"], [");", undefined]],
];

export function CodeWindow({ lines = DAY_ONE, title = "day_01.ts", className }: { lines?: Token[][]; title?: string; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "overflow-hidden rounded-2xl border border-white/10 bg-[hsl(var(--ink-deep)/0.9)] font-mono text-[13px] leading-6 shadow-2xl backdrop-blur",
        className,
      )}
    >
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="h-3 w-3 rounded-full bg-rose-400/80" />
        <span className="h-3 w-3 rounded-full bg-amber-300/80" />
        <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
        <span className="ml-3 text-xs text-white/50">{title}</span>
      </div>
      <div className="px-4 py-3">
        {lines.map((line, index) => (
          <div key={index} className="flex gap-4 whitespace-pre">
            <span className="w-4 select-none text-right text-white/25">{index + 1}</span>
            <span className="text-white/90">
              {line.map(([text, tone], part) => (
                <span key={part} className={tone ? TONE[tone] : undefined}>
                  {text}
                </span>
              ))}
              {index === lines.length - 1 ? <span className="caret ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-white/80" /> : null}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CircuitLines({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 300" fill="none" aria-hidden className={className}>
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 40h80l30 30h90" />
        <path d="M0 120h50l20-20h70l20 20h110" />
        <path d="M400 60h-70l-25 25v60l-20 20h-60" />
        <path d="M400 220h-90l-30-30h-70" />
        <path d="M0 250h120l25 25h85l20-20h150" />
        <path d="M260 0v40l-20 20" />
      </g>
      <g fill="currentColor">
        <circle cx="200" cy="70" r="4" />
        <circle cx="270" cy="120" r="4" />
        <circle cx="225" cy="165" r="4" />
        <circle cx="210" cy="190" r="4" />
        <circle cx="240" cy="60" r="4" />
      </g>
      <g stroke="currentColor" strokeWidth="1.5">
        <circle cx="80" cy="40" r="5" />
        <circle cx="140" cy="100" r="5" />
        <circle cx="305" cy="85" r="5" />
        <circle cx="145" cy="275" r="5" />
      </g>
    </svg>
  );
}

const NODES: [number, number][] = [
  [30, 120],
  [80, 50],
  [160, 30],
  [220, 85],
  [200, 160],
  [100, 180],
];

export function StarGraph({ className }: { className?: string }) {
  const center: [number, number] = [125, 105];
  return (
    <svg viewBox="0 0 250 210" fill="none" aria-hidden className={className}>
      <g stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 5">
        {NODES.map(([x, y], index) => {
          const [nx, ny] = NODES[(index + 1) % NODES.length]!;
          return <line key={`ring-${index}`} x1={x} y1={y} x2={nx} y2={ny} />;
        })}
      </g>
      <g stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5">
        {NODES.filter((_, index) => index % 2 === 1).map(([x, y]) => (
          <line key={`spoke-${x}`} x1={center[0]} y1={center[1]} x2={x} y2={y} />
        ))}
      </g>
      {NODES.map(([x, y]) => (
        <circle key={`node-${x}`} cx={x} cy={y} r="6" className="fill-[hsl(var(--ink))]" stroke="currentColor" strokeWidth="2" />
      ))}
      <path
        d="M125 78 L132 98 L152 105 L132 112 L125 132 L118 112 L98 105 L118 98 Z"
        className="fill-amber-300"
      />
      <circle cx={center[0]} cy={center[1]} r="34" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />
      <g className="fill-current font-mono" fontSize="12" fillOpacity="0.7">
        <text x="66" y="36">{"</>"}</text>
        <text x="200" y="66">{"{ }"}</text>
        <text x="184" y="186">O(n)</text>
        <text x="8" y="146">01</text>
      </g>
    </svg>
  );
}

export function DhruvaMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden className={className}>
      <path d="M13 12 L5 20 L13 28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 12 L35 20 L27 28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 11 L22.5 17.5 L29 20 L22.5 22.5 L20 29 L17.5 22.5 L11 20 L17.5 17.5 Z" className="fill-amber-300" />
    </svg>
  );
}

export function TerminalArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 90" fill="none" aria-hidden className={className}>
      <rect x="1" y="1" width="138" height="88" rx="12" className="fill-[hsl(var(--ink-deep))]" />
      <circle cx="16" cy="15" r="3.5" className="fill-rose-400/80" />
      <circle cx="28" cy="15" r="3.5" className="fill-amber-300/80" />
      <circle cx="40" cy="15" r="3.5" className="fill-emerald-400/80" />
      <path d="M18 44 L28 52 L18 60" className="stroke-[hsl(var(--glow))]" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="36" y="56" width="16" height="4" rx="2" className="caret fill-white/80" />
      <rect x="18" y="72" width="60" height="4" rx="2" className="fill-white/15" />
    </svg>
  );
}

const DAILY_LINES = [
  "Bugs are lessons with line numbers.",
  "Small commits, every day, become a big project.",
  "Start before you feel ready. Confidence compiles along the way.",
  "Read the error message slowly. It is trying to help you.",
  "Every engineer you admire once wrote their first Hello, World.",
  "A working program today. A cleaner one in the next commit.",
  "Stuck is part of the loop. Ask your mentor, then run it again.",
];

export function dailyLine(date = new Date()): string {
  const start = new Date(date.getFullYear(), 0, 0).getTime();
  const day = Math.floor((date.getTime() - start) / 86_400_000);
  return DAILY_LINES[day % DAILY_LINES.length]!;
}
