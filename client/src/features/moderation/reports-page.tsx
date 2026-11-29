import type { ModerationAction, ReportQueueItem } from "@dhruva/shared";
import { Ban, EyeOff, Flag, MessageSquare, ShieldCheck, TriangleAlert, User, X, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Spinner } from "@/components/states/spinner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { textareaClass } from "@/components/ui/field";
import { PageHero } from "@/components/ui/page-hero";
import { toast } from "@/components/ui/toast";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import { ApiError, listReports, resolveReport } from "./api";
import { useLiveRefresh } from "@/lib/live";

const ACTIONS: { action: ModerationAction; label: string; icon: LucideIcon }[] = [
  { action: "DISMISS", label: "Dismiss", icon: X },
  { action: "HIDE", label: "Hide content", icon: EyeOff },
  { action: "WARN", label: "Warn", icon: TriangleAlert },
  { action: "SUSPEND", label: "Suspend account", icon: Ban },
];

const TARGET_ICON: Record<ReportQueueItem["targetType"], LucideIcon> = {
  POST: MessageSquare,
  COMMENT: MessageSquare,
  MESSAGE: MessageSquare,
  USER: User,
};

const STATUS_TONE: Record<ReportQueueItem["status"], string> = {
  OPEN: "border-amber-200 bg-amber-50 text-amber-800",
  DISMISSED: "bg-muted text-muted-foreground",
  ACTION_TAKEN: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

export function ReportsPage() {
  const [rows, setRows] = useState<ReportQueueItem[] | null>(null);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<string | null>(null);

  async function reload(includeClosed: boolean) {
    const next = await listReports(includeClosed ? undefined : "OPEN");
    setRows(next);
  }
  useLiveRefresh(() => void reload(closed).catch(() => undefined));

  useEffect(() => {
    void reload(closed).catch((caught: unknown) => {
      setError(caught instanceof ApiError ? caught.message : "Reports could not be loaded.");
    });
  }, [closed]);

  async function act(report: ReportQueueItem, action: ModerationAction) {
    const note = notes[report.id]?.trim() ?? "";
    if (!note) {
      setError("Write a note before resolving a report.");
      return;
    }
    setPending(report.id);
    setError(null);
    try {
      await resolveReport(report.id, { action, note });
      toast.success("Report resolved. The decision was audited.");
      await reload(closed);
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : "The report could not be resolved.");
    } finally {
      setPending(null);
    }
  }

  if (error && !rows) {
    return <ErrorState title="Reports could not be opened" description={error} />;
  }
  if (!rows) {
    return <Spinner />;
  }

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ tail -f reports.log"
        title="Moderation queue"
        description="Dismiss a report, hide the content, warn the person, or suspend the account. Suspending deactivates the account. Every decision is audited."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Report filter" className="inline-flex rounded-full border bg-card p-1 shadow-sm">
          {[
            [false, "Open"],
            [true, "Everything"],
          ].map(([value, label]) => (
            <button
              key={String(label)}
              type="button"
              role="tab"
              aria-selected={closed === value}
              onClick={() => setClosed(Boolean(value))}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                closed === value ? "bg-[hsl(var(--ink))] text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          {rows.length} report{rows.length === 1 ? "" : "s"}
        </p>
      </div>

      {error ? <ErrorState title="Something went wrong" description={error} /> : null}

      {rows.length === 0 ? (
        <EmptyState title="No reports" description={closed ? "Nothing has been reported." : "The open queue is clear."} />
      ) : (
        <ul className="space-y-4">
          {rows.map((report) => {
            const Icon = TARGET_ICON[report.targetType] ?? Flag;
            return (
              <li key={report.id} className={cn("rounded-2xl border bg-card p-5 shadow-card", report.status === "OPEN" && "border-amber-200")}>
                <div className="flex flex-wrap items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                        {report.targetType.toLowerCase()}
                      </span>
                      <Badge className={STATUS_TONE[report.status]}>{report.status.replace("_", " ").toLowerCase()}</Badge>
                      {report.target?.hidden ? <Badge className="bg-muted text-muted-foreground">Hidden</Badge> : null}
                      <span className="text-xs text-muted-foreground">{timeAgo(report.createdAt)}</span>
                    </div>
                    <blockquote className="mt-2 border-l-2 border-primary/40 pl-3 text-sm italic text-foreground/80">
                      {report.target?.excerpt ?? "Content no longer available"}
                    </blockquote>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Avatar name={report.reportedByName} className="h-5 w-5 text-[9px]" />
                        Reported by {report.reportedByName}
                      </span>
                      {report.target?.authorName ? <span>about {report.target.authorName}</span> : null}
                    </div>
                    <p className="mt-3 rounded-xl bg-muted/60 px-3 py-2 text-sm">
                      <span className="mr-1 font-semibold">Reason:</span>
                      {report.reason}
                    </p>
                  </div>
                </div>

                {report.status === "OPEN" ? (
                  <div className="mt-4 space-y-3 border-t pt-4">
                    <textarea
                      aria-label={`Note for ${report.target?.excerpt ?? "report"}`}
                      className={cn(textareaClass, "min-h-20")}
                      value={notes[report.id] ?? ""}
                      onChange={(event) => setNotes((current) => ({ ...current, [report.id]: event.target.value }))}
                      placeholder="Why you are resolving it this way"
                    />
                    <div className="flex flex-wrap gap-2">
                      {ACTIONS.map((item) => (
                        <Button
                          key={item.action}
                          type="button"
                          size="sm"
                          variant={item.action === "SUSPEND" ? "destructive" : "outline"}
                          disabled={pending === report.id || (item.action === "HIDE" && report.targetType === "USER")}
                          onClick={() => void act(report, item.action)}
                        >
                          <item.icon className="h-4 w-4" aria-hidden />
                          {item.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden />
                    <span>{report.resolution ?? "Closed"}</span>
                    {report.resolvedAt ? <span>· {new Date(report.resolvedAt).toLocaleString()}</span> : null}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
