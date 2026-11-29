import type { AdminAnalytics, ExportKind } from "@dhruva/shared";
import { Activity, AlertTriangle, Download, FileSpreadsheet, GraduationCap, UserCheck, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { adminAnalytics, ApiError, createExport, readExport } from "./api";
import { IndicatorBadge } from "./progress-panel";
import { useLiveRefresh } from "@/lib/live";

const EXPORTS: { kind: ExportKind; label: string }[] = [
  { kind: "STUDENT_PROGRESS", label: "Student progress" },
  { kind: "MENTOR_ALLOCATION", label: "Mentor allocation" },
  { kind: "ASSESSMENTS", label: "Assessments" },
  { kind: "COHORT_PERFORMANCE", label: "Cohort performance" },
];

function Tile({ icon: Icon, label, value, tone }: { icon: LucideIcon; label: string; value: number; tone: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-card">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-serif text-3xl font-semibold leading-tight">{value}</p>
      </div>
    </div>
  );
}

function Bar({ pct }: { pct: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-gradient-to-r from-primary to-[hsl(var(--glow))]" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

export function AdminAnalyticsPanel() {
  const [overview, setOverview] = useState<AdminAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [busy, setBusy] = useState<ExportKind | null>(null);

  useLiveRefresh(() => {
    void adminAnalytics().then(setOverview).catch(() => undefined);
  });

  useEffect(() => {
    void adminAnalytics()
      .then(setOverview)
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : "The overview could not be loaded.");
      });
  }, []);

  async function requestReport(kind: ExportKind) {
    setBusy(kind);
    setExportError(null);
    setDownloadUrl(null);
    try {
      let job = await createExport({ kind });
      for (let attempt = 0; attempt < 10 && job.status === "PENDING"; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        job = await readExport(job.id);
      }
      if (job.status === "FAILED" || !job.downloadUrl) {
        setExportError("The report could not be prepared.");
        return;
      }
      setDownloadUrl(job.downloadUrl);
    } catch (caught: unknown) {
      setExportError(caught instanceof ApiError ? caught.message : "The report could not be requested.");
    } finally {
      setBusy(null);
    }
  }

  if (error) {
    return <p className="text-sm text-muted-foreground">{error}</p>;
  }
  if (!overview) {
    return null;
  }

  const busiest = Math.max(1, ...overview.mentorWorkload.map((mentor) => mentor.students));

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile icon={Activity} label="Active users" value={overview.totals.activeUsers} tone="bg-primary/10 text-primary" />
        <Tile icon={GraduationCap} label="Students" value={overview.totals.students} tone="bg-sky-100 text-sky-700" />
        <Tile icon={UserCheck} label="Mentors" value={overview.totals.mentors} tone="bg-emerald-100 text-emerald-700" />
        <Tile icon={AlertTriangle} label="Flagged" value={overview.flagged.length} tone="bg-rose-100 text-rose-700" />
      </div>
      <p className="text-xs text-muted-foreground">{overview.supportNote}</p>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-xl">Mentor workload</h2>
            <Users className="h-4 w-4 text-muted-foreground" aria-hidden />
          </div>
          <div className="mt-4 grid gap-4 text-sm">
            {overview.mentorWorkload.length === 0 ? <p className="text-muted-foreground">No mentors yet.</p> : null}
            {overview.mentorWorkload.map((mentor) => (
              <div key={mentor.mentorId} className="flex items-center gap-3">
                <Avatar name={mentor.name} className="h-9 w-9" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{mentor.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {mentor.students} student{mentor.students === 1 ? "" : "s"} · {mentor.pendingSubmissions} to review · {mentor.needingSupport} flagged
                    </span>
                  </div>
                  <Bar pct={(mentor.students / busiest) * 100} />
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-xl">Cohorts and branches</h2>
            <span className="font-mono text-xs text-muted-foreground">
              readings opened {overview.resourceCompletion.opened}/{overview.resourceCompletion.published}
            </span>
          </div>
          <div className="mt-4 grid gap-4 text-sm">
            {overview.cohorts.map((cohort) => (
              <div key={cohort.cohortId} className="space-y-1.5">
                <div className="flex justify-between gap-3">
                  <span className="font-medium">{cohort.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {cohort.completionPct ?? "—"}% complete · {cohort.needingSupport} flagged
                  </span>
                </div>
                <Bar pct={cohort.completionPct ?? 0} />
              </div>
            ))}
            {overview.branches.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {overview.branches.map((branch) => (
                  <span key={branch.branch} className="rounded-full bg-muted px-3 py-1 text-xs">
                    <span className="font-semibold">{branch.branch}</span>{" "}
                    <span className="text-muted-foreground">{branch.averageScore ?? "—"}% assessment average</span>
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {overview.flagged.length > 0 ? (
        <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-card">
          <h2 className="text-xl">Students flagged for support</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {overview.flagged.map((student) => (
              <div key={student.studentId} className="flex items-start gap-3 rounded-xl border bg-card p-3">
                <Avatar name={student.name} className="h-9 w-9" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{student.name}</p>
                    <IndicatorBadge indicator={student.supportIndicator} />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{student.supportReasons.join(" ")}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl">Reports</h2>
            <p className="text-xs text-muted-foreground">Each report runs as a job and returns a download link that lasts 15 minutes.</p>
          </div>
          {downloadUrl ? (
            <Button asChild size="sm">
              <a href={downloadUrl}>
                <Download className="h-4 w-4" aria-hidden />
                Download report
              </a>
            </Button>
          ) : null}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {EXPORTS.map((item) => (
            <button
              key={item.kind}
              type="button"
              disabled={busy !== null}
              onClick={() => void requestReport(item.kind)}
              className="flex items-center gap-3 rounded-xl border bg-background px-3 py-3 text-left text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-60"
            >
              <FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden />
              {busy === item.kind ? "Preparing…" : item.label}
            </button>
          ))}
        </div>
        {exportError ? <p className="mt-3 text-sm text-destructive">{exportError}</p> : null}
      </section>
    </div>
  );
}
