import type { DailyPlan } from "@dhruva/shared";
import { BookOpenText, Code2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { Spinner } from "@/components/states/spinner";
import { Badge } from "@/components/ui/badge";
import { ApiError, getMyPlan } from "./api";
import { useLiveRefresh } from "@/lib/live";

function formatDue(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function formatDay(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) {
    return value;
  }
  return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(
    new Date(year, month - 1, day),
  );
}

export function PlanPanel() {
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  useLiveRefresh(() => {
    void getMyPlan().then(setPlan).catch(() => undefined);
  });

  useEffect(() => {
    const controller = new AbortController();
    void getMyPlan()
      .then((result) => {
        if (!controller.signal.aborted) {
          setPlan(result);
        }
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(caught instanceof ApiError ? caught.message : "Today's plan could not be loaded.");
        }
      });
    return () => controller.abort();
  }, []);

  if (error) {
    return <ErrorState title="Plan unavailable" description={error} />;
  }
  if (!plan) {
    return <Spinner />;
  }

  const quiet = plan.items.length === 0 && plan.deadlines.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs text-primary">{"plan.today()"}</p>
        <p className="text-sm text-muted-foreground">{formatDay(plan.date)}</p>
        <h2 className="text-2xl">
          {plan.path ? `${plan.path.title} · ${plan.path.dayTitle}` : "No scheduled day"}
        </h2>
        {plan.dayNumber ? <p className="text-sm text-muted-foreground">Day {plan.dayNumber} of the program</p> : null}
      </div>
      {quiet ? <EmptyState title="Nothing scheduled" description="A published plan or assignment will show up here." /> : null}
      {plan.items.length > 0 ? (
        <ul className="grid gap-3">
          {plan.items.map((item) => (
            <li key={`${item.source}-${item.kind}-${item.refId}`} className="rounded-2xl border bg-card px-5 py-4 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  {item.kind === "RESOURCE" ? <BookOpenText className="h-5 w-5" aria-hidden /> : <Code2 className="h-5 w-5" aria-hidden />}
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {item.source === "INDIVIDUAL" ? "Assigned to you" : item.kind === "RESOURCE" ? "Reading" : "Assignment"}
                  </p>
                  {item.kind === "RESOURCE" && item.title ? (
                    <Link className="mt-1 inline-block font-semibold text-foreground hover:text-primary" to={`/student/resources/${item.refId}`}>
                      {item.title}
                    </Link>
                  ) : item.kind === "ASSIGNMENT" && item.recipientId ? (
                    <Link className="mt-1 inline-block font-semibold text-foreground hover:text-primary" to={`/student/assignments/${item.recipientId}`}>
                      {item.title ?? "Assignment"}
                    </Link>
                  ) : (
                    <p className="mt-1 font-semibold">{item.title ?? "Untitled"}</p>
                  )}
                </div>
                </div>
                <div className="flex gap-2">
                  {item.required ? <Badge>Required</Badge> : null}
                  {item.state ? <Badge>{item.state.replaceAll("_", " ")}</Badge> : null}
                  {item.overdue ? <Badge className="border-amber-200 bg-amber-50 text-amber-800">Overdue</Badge> : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {plan.deadlines.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Deadlines</h3>
          <ul className="grid gap-2">
            {plan.deadlines.map((item) => (
              <li key={item.recipientId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <Link className="underline" to={`/student/assignments/${item.recipientId}`}>
                  {item.title}
                </Link>
                <span className="text-muted-foreground">
                  {formatDue(item.dueDate)}
                  {item.overdue ? " · Overdue" : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
