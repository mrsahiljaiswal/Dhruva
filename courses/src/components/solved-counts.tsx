import { SiteLogo } from "@/components/site-logo";

const sites = [
  { key: "leetcode", label: "LeetCode", url: "leetcodeUrl", solved: "leetcodeSolved" },
  { key: "gfg", label: "GeeksforGeeks", url: "gfgUrl", solved: "gfgSolved" },
  { key: "hackerrank", label: "HackerRank", url: "hackerrankUrl", solved: "hackerrankSolved" },
] as const;

type Counts = {
  leetcodeUrl: string | null;
  gfgUrl: string | null;
  hackerrankUrl: string | null;
  leetcodeSolved: number | null;
  gfgSolved: number | null;
  hackerrankSolved: number | null;
};

export function SolvedCounts({ person, linked = true }: { person: Counts; linked?: boolean }) {
  const rows = sites.filter((site) => person[site.url]);
  if (rows.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {rows.map((site) => {
        const href = person[site.url];
        const count = person[site.solved];
        const className = "inline-flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5";
        const body = (
          <>
            <SiteLogo source={site.label} url={href ?? undefined} className="h-5 w-5" />
            <span className="font-mono text-[11px] text-muted-foreground">{site.label}</span>
            <span className="font-mono text-sm font-medium text-foreground">{count === null ? "—" : count}</span>
          </>
        );
        return (
          <li key={site.key}>
            {linked && href ? (
              <a href={href} target="_blank" rel="noreferrer" className={`${className} transition hover:border-primary/40`}>
                {body}
              </a>
            ) : (
              <span className={className}>{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
