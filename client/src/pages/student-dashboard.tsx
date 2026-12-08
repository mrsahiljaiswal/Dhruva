import { Link } from "react-router-dom";
import { ApiStatus } from "@/components/api-status";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/ui/page-hero";
import { ProgressPanel } from "@/features/analytics/progress-panel";
import { useAuth } from "@/features/auth/auth-context";
import { PlanPanel } from "@/features/learning/plan-panel";

export function StudentDashboard() {
  const { user } = useAuth();
  const name = user?.name.trim().split(/\s+/)[0];

  return (
    <section className="space-y-8">
      <PageHero
        kicker={name ? `Welcome back, ${name}` : "Welcome back"}
        title="Today"
        description="Your plan for today, plus anything assigned just to you."
      >
        <ApiStatus />
      </PageHero>
      <ProgressPanel />
      <PlanPanel />
      <Button asChild variant="secondary">
        <Link to="/student/assignments">All assignments</Link>
      </Button>
    </section>
  );
}
