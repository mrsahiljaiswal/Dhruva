export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="29" height="29" rx="6" fill="currentColor" />
      <path
        d="M9 10.5 15.5 16 9 21.5"
        fill="none"
        stroke="hsl(var(--background))"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M17 21.5h7" stroke="hsl(var(--background))" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
