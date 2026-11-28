import type { AuditEntry, LearningActivity } from "@dhruva/shared";
import { Activity, History, Lock, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHero } from "@/components/ui/page-hero";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError as ProgressError, studentProgress } from "@/features/analytics/api";
import { ApiError, auditHistory, listAudit } from "./api";

const fields = [
  ["actorId", "Actor"],
  ["action", "Action"],
  ["subjectType", "Subject type"],
  ["subjectId", "Subject id"],
  ["from", "From"],
  ["to", "To"],
] as const;

function presentWhen(value: string) {
  return new Date(value).toLocaleString();
}

function actionTone(action: string) {
  if (action.startsWith("security.")) return "bg-rose-50 text-rose-700 ring-rose-200";
  if (action.startsWith("moderation.")) return "bg-amber-50 text-amber-800 ring-amber-200";
  return "bg-primary/10 text-primary ring-primary/20";
}

export function AuditPage() {
  const [filters, setFilters] = useState<Record<(typeof fields)[number][0], string>>({
    actorId: "",
    action: "",
    subjectType: "",
    subjectId: "",
    from: "",
    to: "",
  });
  const [rows, setRows] = useState<AuditEntry[] | null>(null);
  const [history, setHistory] = useState<AuditEntry[] | null>(null);
  const [activity, setActivity] = useState<LearningActivity[] | null>(null);
  const [studentId, setStudentId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  async function search(event?: FormEvent) {
    event?.preventDefault();
    setError(null);
    const query: Record<string, string> = {};
    for (const [key, value] of Object.entries(filters)) {
      if (!value) {
        continue;
      }
      query[key] = key === "from" || key === "to" ? new Date(value).toISOString() : value;
    }
    try {
      const page = await listAudit(query);
      setRows(page.data);
      setTotal(page.total);
      setHistory(null);
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : "The audit log could not be loaded.");
    }
  }

  async function loadHistory() {
    if (!filters.subjectType || !filters.subjectId) {
      setError("Enter a subject type and id to read one record's history.");
      return;
    }
    setError(null);
    try {
      setHistory(await auditHistory(filters.subjectType, filters.subjectId));
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : "That history could not be loaded.");
    }
  }

  async function loadActivity(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setActivity(null);
    try {
      const progress = await studentProgress(studentId.trim());
      setActivity(progress.activity);
    } catch (caught: unknown) {
      setError(caught instanceof ProgressError ? caught.message : "Learning activity could not be loaded.");
    }
  }

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ git log --all --no-rewrite"
        title="Audit log"
        description="Read who did what. The log cannot be edited. Learning activity is kept in a separate record and shown below."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            Append-only
          </span>
        }
      />
      {error ? <ErrorState title="Something went wrong" description={error} /> : null}

      <form className="rounded-2xl border bg-card p-5 shadow-card" onSubmit={(event) => void search(event)}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(([key, label]) => (
            <label key={key} className="space-y-1 text-sm">
              <span>{label}</span>
              <Input
                aria-label={label}
                className={key === "actorId" || key === "subjectId" || key === "action" ? "font-mono" : undefined}
                placeholder={key === "action" ? "security.access_denied" : key === "subjectType" ? "Report" : undefined}
                type={key === "from" || key === "to" ? "datetime-local" : "text"}
                value={filters[key]}
                onChange={(event) => setFilters((current) => ({ ...current, [key]: event.target.value }))}
              />
            </label>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="submit">
            <Search className="h-4 w-4" aria-hidden />
            Search
          </Button>
          <Button type="button" variant="outline" onClick={() => void loadHistory()}>
            <History className="h-4 w-4" aria-hidden />
            Record history
          </Button>
        </div>
      </form>

      {rows && rows.length === 0 ? <EmptyState title="No audit entries" description="Nothing matches these filters." /> : null}
      {rows && rows.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-card">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <p className="font-semibold">Entries</p>
            <p className="font-mono text-xs text-muted-foreground">{total} entries</p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{presentWhen(row.createdAt)}</TableCell>
                  <TableCell>
                    <span className={`rounded-md px-2 py-0.5 font-mono text-xs ring-1 ${actionTone(row.action)}`}>{row.action}</span>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{row.actorId ?? "System"}</TableCell>
                  <TableCell className="text-xs">
                    {row.subjectType}
                    {row.subjectId ? <span className="font-mono text-muted-foreground"> {row.subjectId}</span> : null}
                  </TableCell>
                  <TableCell className="text-sm">{row.reason ?? ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      {history ? (
        <div className="rounded-2xl border bg-card p-5 shadow-card">
          <h2 className="text-xl">Record history</h2>
          {history.length === 0 ? (
            <div className="mt-3">
              <EmptyState title="No history" description="This record has no audit entries." />
            </div>
          ) : (
            <ol className="mt-4 space-y-3 border-l-2 border-primary/20 pl-5">
              {history.map((row) => (
                <li key={row.id} className="relative text-sm">
                  <span aria-hidden className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card bg-primary" />
                  <span className="block text-xs text-muted-foreground">{presentWhen(row.createdAt)}</span>
                  <span className="font-mono">{row.action}</span>
                  {row.reason ? <span className="text-muted-foreground"> · {row.reason}</span> : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : null}

      <form className="rounded-2xl border bg-card p-5 shadow-card" onSubmit={(event) => void loadActivity(event)}>
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Activity className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-xl">Learning activity</h2>
            <p className="text-sm text-muted-foreground">This list is the student's learning events. It is not written into the audit log.</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Input
            aria-label="Student id"
            className="max-w-sm font-mono"
            value={studentId}
            onChange={(event) => setStudentId(event.target.value)}
            placeholder="Student id"
            required
          />
          <Button type="submit">Show activity</Button>
        </div>
        {activity && activity.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No learning activity" description="This student has no learning events yet." />
          </div>
        ) : null}
        {activity && activity.length > 0 ? (
          <ol className="mt-5 space-y-3 border-l-2 border-primary/20 pl-5">
            {activity.map((event) => (
              <li key={`${event.type}-${event.refId}-${event.occurredAt}`} className="relative text-sm">
                <span aria-hidden className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card bg-primary" />
                <span className="block text-xs text-muted-foreground">{presentWhen(event.occurredAt)}</span>
                <span className="font-mono font-medium">{event.type}</span>
                <span className="text-muted-foreground"> · {event.refType}</span>
              </li>
            ))}
          </ol>
        ) : null}
      </form>
    </section>
  );
}
