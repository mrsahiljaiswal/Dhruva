import type { RecipientView } from "@dhruva/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { Spinner } from "@/components/states/spinner";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/features/auth/auth-context";
import { useLiveRefresh } from "@/lib/live";
import { ApiError, getMyAssignments, getStudentAssignments } from "./api";
import { PROBLEM_DIFFICULTY_LABEL, difficultyTone, languageLabel } from "./coding-problem";

function formatDue(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function WorkList({ studentId }: { studentId?: string }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<RecipientView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useLiveRefresh(() => {
    void (studentId ? getStudentAssignments(studentId) : getMyAssignments()).then(setRows).catch(() => undefined);
  });

  useEffect(() => {
    const controller = new AbortController();
    const load = studentId ? getStudentAssignments(studentId) : getMyAssignments();
    void load
      .then((result) => {
        if (!controller.signal.aborted) {
          setRows(result);
        }
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(caught instanceof ApiError ? caught.message : "Assignments could not be loaded.");
        }
      });
    return () => controller.abort();
  }, [studentId]);

  if (error) {
    return <ErrorState title="Assignments unavailable" description={error} />;
  }
  if (!rows) {
    return <Spinner />;
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        title="No assignments"
        description={
          studentId
            ? "Published work for this student will be listed here."
            : "When your mentor publishes work, it will show up here."
        }
      />
    );
  }

  function href(id: string): string {
    if (!studentId || user?.role === "STUDENT") {
      return `/student/assignments/${id}`;
    }
    const root = user?.role === "ADMIN" ? "admin" : "mentor";
    return `/${root}/students/${studentId}/assignments/${id}`;
  }

  return (
    <ul className="grid gap-3">
      {rows.map((row) => (
        <li key={row.id} className="rounded-2xl border bg-card px-5 py-4 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Link className="font-semibold hover:text-primary" to={href(row.id)}>
                {row.assignment.title}
              </Link>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{row.assignment.description}</p>
              {row.assignment.language ? (
                <p className="mt-2 flex flex-wrap gap-2 text-xs">
                  {row.assignment.problemDifficulty ? (
                    <span className={`rounded-full border px-2 py-0.5 font-medium ${difficultyTone(row.assignment.problemDifficulty)}`}>
                      {PROBLEM_DIFFICULTY_LABEL[row.assignment.problemDifficulty]}
                    </span>
                  ) : null}
                  <span className="rounded-full bg-muted px-2 py-0.5 font-mono">{languageLabel(row.assignment.language)}</span>
                </p>
              ) : null}
              <p className="mt-2 text-sm">Due {formatDue(row.assignment.dueDate)}</p>
              {row.assignment.resourceId && !studentId ? (
                <Link className="mt-2 inline-block text-sm font-medium text-primary hover:underline" to={`/student/resources/${row.assignment.resourceId}`}>
                  Open the reading
                </Link>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Badge>{row.state.replaceAll("_", " ")}</Badge>
              {row.overdue ? <Badge className="border-amber-200 bg-amber-50 text-amber-800">Overdue</Badge> : null}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
