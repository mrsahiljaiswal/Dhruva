import type { MentorAnalytics } from "@dhruva/shared";
import { ArrowRight, ClipboardCheck, GraduationCap, HelpCircle, Library, MessageCircle, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiStatus } from "@/components/api-status";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHero, heroButton, heroGhostButton } from "@/components/ui/page-hero";
import { EmptyState } from "@/components/states/empty-state";
import { mentorAnalytics } from "@/features/analytics/api";
import { IndicatorBadge } from "@/features/analytics/progress-panel";
import { useAuth } from "@/features/auth/auth-context";

type Student = { id: string; name: string; email: string; branch: string | null };

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-sm">
      <div className="flex items-center gap-2 text-xs text-white/60">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </div>
      <p className="mt-1 font-serif text-3xl font-semibold">{value}</p>
    </div>
  );
}

function Shortcut({ to, icon: Icon, title, hint }: { to: string; icon: LucideIcon; title: string; hint: string }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/40"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
    </Link>
  );
}

export function MentorDashboard() {
  const { user, listMentorStudents } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [analytics, setAnalytics] = useState<MentorAnalytics | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }
    void listMentorStudents(user.id)
      .then((rows) => setStudents(Array.isArray(rows) ? rows : []))
      .catch(() => setStudents([]));
    void mentorAnalytics()
      .then(setAnalytics)
      .catch(() => setAnalytics(null));
  }, [listMentorStudents, user]);

  const pending = analytics?.pendingSubmissions ?? 0;
  const doubts = analytics?.unansweredDoubts ?? 0;
  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <section className="space-y-6">
      <PageHero
        kicker={`$ git log --author="${firstName.toLowerCase()}" --since=today`}
        title="Mentor dashboard"
        description={`${greeting()}, ${firstName}. ${
          pending + doubts === 0
            ? "Nothing is waiting on you. A good moment to check in with a student."
            : `${pending} submission${pending === 1 ? "" : "s"} to review and ${doubts} doubt${doubts === 1 ? "" : "s"} waiting for an answer.`
        }`}
        actions={
          <>
            <Button asChild variant="outline" className={heroGhostButton}>
              <Link to="/mentor/assignments">Assignments</Link>
            </Button>
            {user?.capabilities.canCreateResources ? (
              <Button asChild variant="outline" className={heroGhostButton}>
                <Link to="/mentor/resources">Library</Link>
              </Button>
            ) : null}
            <Button asChild className={heroButton}>
              <Link to="/messages">
                <MessageCircle className="h-4 w-4" aria-hidden />
                Messages
              </Link>
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat icon={Users} label="Assigned students" value={analytics?.assignedStudents ?? students.length} />
          <Stat
            icon={GraduationCap}
            label="Completion"
            value={analytics?.completionPct === null || analytics?.completionPct === undefined ? "—" : `${analytics.completionPct}%`}
          />
          <Stat icon={ClipboardCheck} label="Pending submissions" value={analytics?.pendingSubmissions ?? "—"} />
          <Stat icon={HelpCircle} label="Unanswered doubts" value={analytics?.unansweredDoubts ?? "—"} />
        </div>
      </PageHero>

      <div className="grid gap-3 md:grid-cols-3">
        <Shortcut to="/forum" icon={HelpCircle} title="Answer doubts" hint="Unanswered questions from the forum and readings" />
        <Shortcut to="/mentor/assignments" icon={ClipboardCheck} title="Set new work" hint="Draft an assignment and publish it" />
        <Shortcut
          to={user?.capabilities.canCreateResources ? "/mentor/resources" : "/mentor/assessments"}
          icon={user?.capabilities.canCreateResources ? Library : GraduationCap}
          title={user?.capabilities.canCreateResources ? "Write a reading" : "Quizzes and attempts"}
          hint={user?.capabilities.canCreateResources ? "Add notes to the library" : "Review written answers"}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl">Your students</h2>
          {analytics ? <p className="text-xs text-muted-foreground">{analytics.supportNote}</p> : null}
        </div>
        <ApiStatus />
      </div>

      {students.length === 0 ? (
        <EmptyState
          title="No students yet"
          description="When an administrator assigns students to you, they will appear in this list."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {students.map((student) => {
            const progress = analytics?.students.find((row) => row.id === student.id);
            const pct = progress?.completionPct ?? null;
            return (
              <article key={student.id} className="rounded-2xl border bg-card p-5 shadow-card">
                <div className="flex items-start gap-3">
                  <Avatar name={student.name} className="h-11 w-11 text-base" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{student.name}</p>
                      {student.branch ? <Badge>{student.branch}</Badge> : null}
                      {progress ? <IndicatorBadge indicator={progress.supportIndicator} /> : null}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">{student.email}</p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Completion</span>
                    <span className="font-mono">{pct === null ? "no work yet" : `${pct}%`}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-gradient-to-r from-primary to-[hsl(var(--glow))]" style={{ width: `${pct ?? 0}%` }} />
                  </div>
                </div>

                {progress ? (
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-muted/60 py-2">
                      <dt className="text-muted-foreground">Pending</dt>
                      <dd className="font-mono text-base font-semibold">{progress.pendingCount}</dd>
                    </div>
                    <div className="rounded-xl bg-muted/60 py-2">
                      <dt className="text-muted-foreground">Overdue</dt>
                      <dd className={`font-mono text-base font-semibold ${progress.overdueCount > 0 ? "text-amber-700" : ""}`}>
                        {progress.overdueCount}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-muted/60 py-2">
                      <dt className="text-muted-foreground">Avg score</dt>
                      <dd className="font-mono text-base font-semibold">
                        {progress.averageScore === null ? "—" : `${Math.round(progress.averageScore)}%`}
                      </dd>
                    </div>
                  </dl>
                ) : null}
                {progress && progress.supportReasons.length > 0 ? (
                  <p className="mt-3 text-xs text-muted-foreground">{progress.supportReasons.join(" · ")}</p>
                ) : null}

                <div className="mt-4 flex gap-2">
                  <Button asChild size="sm" className="flex-1">
                    <Link to={`/mentor/students/${student.id}/assignments`}>Work</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="flex-1">
                    <Link to="/messages">
                      <MessageCircle className="h-4 w-4" aria-hidden />
                      Message
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
