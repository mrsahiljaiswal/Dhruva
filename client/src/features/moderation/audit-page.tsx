import type { AuditEntry, LearningActivity, LearningEventType } from "@dhruva/shared";
import { Activity, History, Lock, Search, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { selectClass } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { PageHero } from "@/components/ui/page-hero";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError as ProgressError, studentProgress } from "@/features/analytics/api";
import { useAuth, type Person } from "@/features/auth/auth-context";
import { listAssignmentDefinitions } from "@/features/learning/api";
import { listResources } from "@/features/resources/api";
import { ApiError, auditHistory, listAudit } from "./api";

const ACTIONS: Record<string, string> = {
  "user.created": "Account created",
  "user.deactivated": "Account deactivated",
  "user.deleted": "Account deleted",
  "user.role_changed": "Role changed",
  "mentor.capabilities_changed": "Mentor permissions changed",
  "mentor.assigned": "Mentor assigned",
  "mentor.reassigned": "Mentor changed",
  "resource.published": "Reading published",
  "resource.archived": "Reading archived",
  "assignment.published": "Assignment published",
  "attempt.finalized": "Quiz attempt finished",
  "moderation.action_taken": "Report resolved",
  "security.access_denied": "Access denied",
  "security.break_glass": "Private chat opened",
  "settings.updated": "Settings changed",
};

const SUBJECTS: Record<string, string> = {
  User: "Person",
  Assignment: "Assignment",
  Resource: "Reading",
  Conversation: "Conversation",
  Message: "Message",
  Report: "Report",
  Announcement: "Announcement",
  AssessmentAttempt: "Quiz attempt",
  Submission: "Submission",
  SubmissionRevision: "Submission",
  DiscussionPost: "Forum post",
  Comment: "Reply",
  LearningPath: "Learning path",
  PlatformSettings: "Platform settings",
  Notification: "Notification",
};

const EVENTS: Record<LearningEventType, string> = {
  RESOURCE_OPENED: "Opened a reading",
  ASSIGNMENT_STARTED: "Started an assignment",
  SUBMISSION_MADE: "Submitted work",
  ATTEMPT_STARTED: "Started a quiz",
  ATTEMPT_GRADED: "Quiz graded",
  DOUBT_ASKED: "Asked a doubt",
};

function presentWhen(value: string) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function actionTone(action: string) {
  if (action.startsWith("security.")) return "bg-rose-50 text-rose-700 ring-rose-200";
  if (action.startsWith("moderation.")) return "bg-amber-50 text-amber-800 ring-amber-200";
  return "bg-primary/10 text-primary ring-primary/20";
}

function shortRef(id: string) {
  return `#${id.replace(/-/g, "").slice(0, 6)}`;
}

type Filters = { actorId: string; action: string; subjectType: string; from: string; to: string };

export function AuditPage() {
  const { listPeople } = useAuth();
  const [filters, setFilters] = useState<Filters>({ actorId: "", action: "", subjectType: "", from: "", to: "" });
  const [people, setPeople] = useState<Person[]>([]);
  const [titles, setTitles] = useState<Map<string, string>>(new Map());
  const [rows, setRows] = useState<AuditEntry[] | null>(null);
  const [history, setHistory] = useState<{ label: string; rows: AuditEntry[] } | null>(null);
  const [activity, setActivity] = useState<LearningActivity[] | null>(null);
  const [studentId, setStudentId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    void listPeople()
      .then(setPeople)
      .catch(() => setPeople([]));
    const found = new Map<string, string>();
    void Promise.allSettled([
      ...(["PUBLISHED", "DRAFT", "ARCHIVED"] as const).map((status) =>
        listResources({ status }).then((page) => page.data.forEach((row) => found.set(row.id, row.title))),
      ),
      listAssignmentDefinitions().then((list) => list.forEach((row) => found.set(row.id, row.title))),
    ]).then(() => setTitles(new Map(found)));
  }, [listPeople]);

  const names = useMemo(() => new Map(people.map((person) => [person.id, person.name])), [people]);
  const students = people.filter((person) => person.role === "STUDENT");

  function subjectName(row: AuditEntry) {
    if (!row.subjectId) return null;
    const recorded = row.after?.participantNames;
    return names.get(row.subjectId) ?? titles.get(row.subjectId) ?? (typeof recorded === "string" ? recorded : null);
  }

  function set(key: keyof Filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  async function search(event?: FormEvent) {
    event?.preventDefault();
    setError(null);
    const query: Record<string, string> = {};
    for (const [key, value] of Object.entries(filters)) {
      if (value) query[key] = key === "from" || key === "to" ? new Date(value).toISOString() : value;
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

  async function loadHistory(row: AuditEntry) {
    if (!row.subjectId) return;
    setError(null);
    try {
      const label = `${SUBJECTS[row.subjectType] ?? row.subjectType} ${subjectName(row) ?? shortRef(row.subjectId)}`;
      setHistory({ label, rows: await auditHistory(row.subjectType, row.subjectId) });
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : "That history could not be loaded.");
    }
  }

  async function loadActivity(event: FormEvent) {
    event.preventDefault();
    if (!studentId) return;
    setError(null);
    setActivity(null);
    try {
      const progress = await studentProgress(studentId);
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
          <label className="space-y-1 text-sm">
            <span>Who</span>
            <NativeSelect aria-label="Actor" className={selectClass} value={filters.actorId} onChange={(event) => set("actorId", event.target.value)}>
              <option value="">Anyone</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </NativeSelect>
          </label>
          <label className="space-y-1 text-sm">
            <span>What happened</span>
            <NativeSelect aria-label="Action" className={selectClass} value={filters.action} onChange={(event) => set("action", event.target.value)}>
              <option value="">Any action</option>
              {Object.entries(ACTIONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </label>
          <label className="space-y-1 text-sm">
            <span>On</span>
            <NativeSelect aria-label="Subject type" className={selectClass} value={filters.subjectType} onChange={(event) => set("subjectType", event.target.value)}>
              <option value="">Anything</option>
              {Object.entries(SUBJECTS)
                .filter(([value]) => value !== "SubmissionRevision")
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </NativeSelect>
          </label>
          <label className="space-y-1 text-sm">
            <span>From</span>
            <Input aria-label="From" type="datetime-local" value={filters.from} onChange={(event) => set("from", event.target.value)} />
          </label>
          <label className="space-y-1 text-sm">
            <span>To</span>
            <Input aria-label="To" type="datetime-local" value={filters.to} onChange={(event) => set("to", event.target.value)} />
          </label>
          <div className="flex items-end">
            <Button type="submit" className="w-full">
              <Search className="h-4 w-4" aria-hidden />
              Search
            </Button>
          </div>
        </div>
      </form>

      {history ? (
        <div className="rounded-2xl border bg-card p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl">Record history</h2>
              <p className="text-sm text-muted-foreground">{history.label}</p>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label="Close history" onClick={() => setHistory(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          {history.rows.length === 0 ? (
            <div className="mt-3">
              <EmptyState title="No history" description="This record has no audit entries." />
            </div>
          ) : (
            <ol className="mt-4 space-y-3 border-l-2 border-primary/20 pl-5">
              {history.rows.map((row) => (
                <li key={row.id} className="relative text-sm">
                  <span aria-hidden className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card bg-primary" />
                  <span className="block text-xs text-muted-foreground">{presentWhen(row.createdAt)}</span>
                  <span className="font-medium">{ACTIONS[row.action] ?? row.action}</span>
                  <span className="text-muted-foreground"> by {row.actorId ? (names.get(row.actorId) ?? "a removed account") : "the system"}</span>
                  {row.reason ? <span className="text-muted-foreground"> · {row.reason}</span> : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : null}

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
                <TableHead>What happened</TableHead>
                <TableHead>Who</TableHead>
                <TableHead>On</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const actor = row.actorId ? names.get(row.actorId) : null;
                const subject = subjectName(row);
                return (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{presentWhen(row.createdAt)}</TableCell>
                    <TableCell>
                      <span title={row.action} className={`whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ${actionTone(row.action)}`}>
                        {ACTIONS[row.action] ?? row.action}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.actorId ? (
                        <span className="flex items-center gap-2">
                          <Avatar name={actor ?? "?"} className="h-6 w-6 text-[10px]" />
                          {actor ?? "Removed account"}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">System</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="text-muted-foreground">{SUBJECTS[row.subjectType] ?? row.subjectType}</span>
                      {row.subjectId ? (
                        subject ? (
                          <span className="font-medium"> {subject}</span>
                        ) : (
                          <span title={row.subjectId} className="font-mono text-xs text-muted-foreground"> {shortRef(row.subjectId)}</span>
                        )
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">{row.reason ?? ""}</TableCell>
                    <TableCell>
                      {row.subjectId ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => void loadHistory(row)}>
                          <History className="h-4 w-4" aria-hidden />
                          History
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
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
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="w-full max-w-sm">
            <NativeSelect aria-label="Student" className={selectClass} value={studentId} onChange={(event) => setStudentId(event.target.value)}>
              <option value="">Choose a student</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Button type="submit" disabled={!studentId}>
            Show activity
          </Button>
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
                <span className="font-medium">{EVENTS[event.type] ?? event.type}</span>
                {titles.get(event.refId) ? <span className="text-muted-foreground"> · {titles.get(event.refId)}</span> : null}
              </li>
            ))}
          </ol>
        ) : null}
      </form>
    </section>
  );
}
