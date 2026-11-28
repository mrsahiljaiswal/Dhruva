import { Link } from "react-router-dom";
import { CircuitLines, StarGraph, dailyLine } from "@/components/art/code-art";
import { ApiStatus } from "@/components/api-status";
import { Button } from "@/components/ui/button";
import { ProgressPanel } from "@/features/analytics/progress-panel";
import { useAuth } from "@/features/auth/auth-context";
import { PlanPanel } from "@/features/learning/plan-panel";

export function StudentDashboard() {
  const { user } = useAuth();
  const name = user?.name.trim().split(/\s+/)[0];
  const handle = (name ?? "student").toLowerCase();

  return (
    <section className="space-y-8">
      <div className="bg-grid-dark relative overflow-hidden rounded-3xl bg-[hsl(248_42%_15%)] px-6 py-8 text-white shadow-card sm:px-8">
        <CircuitLines className="pointer-events-none absolute -bottom-10 -left-10 w-96 text-violet-300/15" />
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-violet-500/30 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="font-mono text-xs text-emerald-300">
              ~/dhruva <span className="text-white/50">$</span> whoami
            </p>
            <p className="mt-1 font-mono text-sm text-white/80">
              {handle}
              {user?.branch ? <span className="text-white/45"> · {user.branch}</span> : null}
              <span className="caret ml-1 inline-block h-3.5 w-2 translate-y-0.5 bg-white/70" aria-hidden />
            </p>
            <p className="mt-4 text-sm text-white/70">{name ? `Welcome back, ${name}` : "Welcome back"}</p>
            <h1 className="mt-1 font-serif text-4xl sm:text-5xl">Today</h1>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              Your plan for today, plus anything assigned just to you.
            </p>
            <p className="mt-5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 font-mono text-xs leading-relaxed text-amber-200">
              <span className="text-white/40">// </span>
              {dailyLine()}
            </p>
            <div className="mt-4">
              <ApiStatus />
            </div>
          </div>
          <StarGraph className="hidden h-48 w-56 text-violet-200 sm:block" />
        </div>
      </div>
      <ProgressPanel />
      <PlanPanel />
      <Button asChild variant="secondary">
        <Link to="/student/assignments">All assignments</Link>
      </Button>
    </section>
  );
}
