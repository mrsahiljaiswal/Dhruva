import { zodResolver } from "@hookform/resolvers/zod";
import {
  BRANCHES,
  PRIORITIES,
  SUBMISSION_TYPES,
  createAssignmentSchema,
  type AssignmentTarget,
  type Branch,
} from "@dhruva/shared";
import { Archive, CalendarClock, ClipboardList, FileCode2, Plus, Send, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { selectClass } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PageHero, heroButton } from "@/components/ui/page-hero";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/auth-context";
import { listResources } from "@/features/resources/api";
import { NativeSelect } from "@/components/ui/native-select";
import { ApiError, archiveAssignment, createAssignment, listAssignmentDefinitions, publishAssignment } from "./api";
import { useLiveRefresh } from "@/lib/live";

function formError(errors: Record<string, unknown>): string | null {
  for (const value of Object.values(errors)) {
    if (!value || typeof value !== "object") {
      continue;
    }
    if ("message" in value && typeof value.message === "string" && value.message) {
      return value.message;
    }
    const nested = formError(value as Record<string, unknown>);
    if (nested) {
      return nested;
    }
  }
  return null;
}

type Definition = Awaited<ReturnType<typeof listAssignmentDefinitions>>[number];

const STATUS_LABEL: Record<Definition["status"], string> = { DRAFT: "Drafts", PUBLISHED: "Published", ARCHIVED: "Archived" };
const SUBMISSION_LABEL: Record<(typeof SUBMISSION_TYPES)[number], string> = {
  TEXT: "Written answer",
  FILE: "File upload",
  REPOSITORY: "Git repository link",
  EDITOR_LINK: "Online editor link",
  NONE: "Nothing to submit",
};
const STATUS_TONE: Record<Definition["status"], string> = {
  DRAFT: "border-amber-200 bg-amber-50 text-amber-800",
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  ARCHIVED: "bg-muted text-muted-foreground",
};

export function AssignmentsPage() {
  const { user, listCohorts, listPeople, listMentorStudents } = useAuth();
  const [rows, setRows] = useState<Definition[]>([]);
  const [cohorts, setCohorts] = useState<{ id: string; name: string }[]>([]);
  const [people, setPeople] = useState<{ id: string; name: string; role: string }[]>([]);
  const [mine, setMine] = useState<{ id: string; name: string }[]>([]);
  const [resources, setResources] = useState<{ id: string; title: string }[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [view, setView] = useState<Definition["status"]>("DRAFT");
  const isAdmin = user?.role === "ADMIN";
  const form = useForm({
    resolver: zodResolver(createAssignmentSchema),
    defaultValues: {
      title: "",
      description: "",
      resourceId: null as string | null,
      targetType: (isAdmin ? "COHORT" : "INDIVIDUAL") as AssignmentTarget,
      targetIds: [] as string[],
      branches: [] as Branch[],
      dueDate: "",
      priority: "NORMAL" as const,
      submissionType: "TEXT" as const,
      language: null as string | null,
      testCases: [] as { name: string; input: string; expectedOutput: string; hidden: boolean }[],
      rubric: [] as { criterion: string; maxPoints: number }[],
    },
  });
  const tests = useFieldArray({ control: form.control, name: "testCases" });
  const targetType = form.watch("targetType");

  function reload() {
    void listAssignmentDefinitions()
      .then(setRows)
      .catch(() => setRows([]));
  }
  useLiveRefresh(reload);

  useEffect(() => {
    reload();
    void listCohorts()
      .then((result) => setCohorts(Array.isArray(result) ? result : []))
      .catch(() => setCohorts([]));
    if (isAdmin) {
      void listPeople()
        .then((result) => setPeople(Array.isArray(result) ? result : []))
        .catch(() => setPeople([]));
    } else if (user) {
      void listMentorStudents(user.id)
        .then((result) => setMine(Array.isArray(result) ? result : []))
        .catch(() => setMine([]));
    }
    void listResources({ status: "PUBLISHED" })
      .then((result) => setResources(result.data.map((row) => ({ id: row.id, title: row.title }))))
      .catch(() => setResources([]));
  }, [isAdmin, listCohorts, listMentorStudents, listPeople, user]);

  const students = isAdmin ? people.filter((person) => person.role === "STUDENT") : mine;
  const mentors = people.filter((person) => person.role === "MENTOR");

  const counts = {
    DRAFT: rows.filter((row) => row.status === "DRAFT").length,
    PUBLISHED: rows.filter((row) => row.status === "PUBLISHED").length,
    ARCHIVED: rows.filter((row) => row.status === "ARCHIVED").length,
  };
  const visible = rows.filter((row) => row.status === view);

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ git commit -m 'new task'"
        title="Assignments"
        description="A draft stays private. Publishing gives one copy to each student the target covers."
        actions={
          <Button type="button" className={heroButton} onClick={() => setComposing(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            New assignment
          </Button>
        }
      />

      {notice ? (
        <p className="animate-rise rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</p>
      ) : null}
      {error && !composing ? <p className="text-sm text-destructive">{error}</p> : null}

      <div role="tablist" aria-label="Assignment status" className="inline-flex rounded-full border bg-card p-1 shadow-sm">
        {(["DRAFT", "PUBLISHED", "ARCHIVED"] as const).map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={view === status}
            onClick={() => setView(status)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              view === status ? "bg-[hsl(var(--ink))] text-white" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {STATUS_LABEL[status]} <span className="ml-1 font-mono text-xs opacity-70">{counts[status]}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={view === "DRAFT" ? "No drafts" : view === "PUBLISHED" ? "Nothing published yet" : "Nothing archived"}
          description={view === "DRAFT" ? "Start a new assignment. It stays private until you publish it." : "Assignments move here as you publish or archive them."}
          action={
            view === "DRAFT" ? (
              <Button type="button" onClick={() => setComposing(true)}>
                <Plus className="h-4 w-4" aria-hidden />
                New assignment
              </Button>
            ) : undefined
          }
        />
      ) : null}

      <ul className="grid gap-4 md:grid-cols-2">
        {visible.map((row) => (
          <li key={row.id} className="flex flex-col rounded-2xl border bg-card p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                {row.language || row.submissionType === "REPOSITORY" || row.submissionType === "EDITOR_LINK" ? <FileCode2 className="h-5 w-5" aria-hidden /> : <ClipboardList className="h-5 w-5" aria-hidden />}
              </span>
              <Badge className={STATUS_TONE[row.status]}>{row.status === "DRAFT" ? "Draft" : STATUS_LABEL[row.status]}</Badge>
            </div>
            <p className="mt-3 font-serif text-lg font-semibold leading-snug">{row.title}</p>
            {row.description ? <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{row.description}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                Due {new Date(row.dueDate).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" })}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                <Users className="h-3.5 w-3.5" aria-hidden />
                {row.status === "DRAFT" ? "Not sent yet" : `${row.recipientCount} recipient${row.recipientCount === 1 ? "" : "s"}`}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 font-mono">{row.submissionType.toLowerCase().replace("_", " ")}</span>
              {row.priority === "HIGH" ? <span className="rounded-full bg-rose-50 px-2.5 py-1 font-medium text-rose-700">High priority</span> : null}
            </div>
            <div className="mt-auto flex items-center gap-2 pt-4">
              {row.status === "DRAFT" ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    void publishAssignment(row.id, row.revision)
                      .then(() => {
                        toast.success(`Published “${row.title}”.`);
                        reload();
                      })
                      .catch((caught: unknown) => {
                        setError(caught instanceof ApiError ? caught.message : "Could not publish.");
                      });
                  }}
                >
                  <Send className="h-4 w-4" aria-hidden />
                  Publish
                </Button>
              ) : null}
              {row.status !== "ARCHIVED" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void archiveAssignment(row.id, row.revision)
                      .then(() => {
                        toast.success(`Archived “${row.title}”.`);
                        reload();
                      })
                      .catch((caught: unknown) => {
                        setError(caught instanceof ApiError ? caught.message : "Could not archive.");
                      });
                  }}
                >
                  <Archive className="h-4 w-4" aria-hidden />
                  Archive
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <p className="font-mono text-xs text-primary">touch assignment.md</p>
            <DialogTitle>New assignment</DialogTitle>
            <p className="text-sm text-muted-foreground">Due dates are stored in UTC. Overdue is calculated when someone reads the work.</p>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={form.handleSubmit(async (values) => {
              setError(null);
              setNotice(null);
              try {
                const created = await createAssignment({
                  ...values,
                  resourceId: values.resourceId || null,
                  language: values.language || null,
                });
                toast.success(`Saved “${created.title}” as a draft.`);
                form.reset();
                setComposing(false);
                setView("DRAFT");
                reload();
              } catch (caught) {
                setError(caught instanceof ApiError ? caught.message : "Could not save the assignment.");
              }
            })}
          >
            <label className="space-y-1 text-sm">
              <span>Title</span>
              <Input {...form.register("title")} />
            </label>
            <label className="space-y-1 text-sm">
              <span>What to do</span>
              <Input {...form.register("description")} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span>Due date</span>
                <Input
                  type="date"
                  onChange={(event) =>
                    form.setValue("dueDate", event.target.value ? `${event.target.value}T23:59:00.000Z` : "", {
                      shouldValidate: true,
                    })
                  }
                />
              </label>
              <label className="space-y-1 text-sm">
                <span>Priority</span>
                <NativeSelect className={selectClass} {...form.register("priority")}>
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority.charAt(0) + priority.slice(1).toLowerCase()}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            </div>
            <label className="space-y-1 text-sm">
              <span>How it will be submitted</span>
              <NativeSelect className={selectClass} {...form.register("submissionType")}>
                {SUBMISSION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {SUBMISSION_LABEL[type]}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="space-y-1 text-sm">
              <span>Reading</span>
              <NativeSelect
                className={selectClass}
                value={form.watch("resourceId") ?? ""}
                onChange={(event) => form.setValue("resourceId", event.target.value || null)}
              >
                <option value="">None</option>
                {resources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resource.title}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="space-y-1 text-sm">
              <span>Who receives it</span>
              <NativeSelect
                className={selectClass}
                value={targetType}
                onChange={(event) => {
                  const next = event.target.value as AssignmentTarget;
                  form.setValue("targetType", next);
                  form.setValue("branches", []);
                  form.setValue("targetIds", !isAdmin && next === "MENTOR_GROUP" && user ? [user.id] : []);
                }}
              >
                {isAdmin ? <option value="COHORT">A cohort</option> : null}
                {isAdmin ? <option value="BRANCH">Branches in a cohort</option> : null}
                {isAdmin ? <option value="MENTOR_GROUP">A mentor's students</option> : null}
                <option value="INDIVIDUAL">Chosen students</option>
                {isAdmin ? null : <option value="MENTOR_GROUP">All of my students</option>}
              </NativeSelect>
            </label>
            {targetType === "COHORT" || targetType === "BRANCH" ? (
              <label className="space-y-1 text-sm">
                <span>Cohort</span>
                <NativeSelect
                  className={selectClass}
                  value={form.watch("targetIds")[0] ?? ""}
                  onChange={(event) => form.setValue("targetIds", event.target.value ? [event.target.value] : [])}
                >
                  <option value="">Select a cohort</option>
                  {cohorts.map((cohort) => (
                    <option key={cohort.id} value={cohort.id}>
                      {cohort.name}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            ) : null}
            {targetType === "BRANCH" ? (
              <fieldset className="space-y-1 text-sm">
                <legend>Branches</legend>
                <div className="flex flex-wrap gap-3">
                  {BRANCHES.map((branch) => (
                    <label key={branch} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={form.watch("branches").includes(branch)}
                        onChange={(event) => {
                          const current = form.getValues("branches");
                          form.setValue(
                            "branches",
                            event.target.checked ? [...current, branch] : current.filter((item) => item !== branch),
                          );
                        }}
                      />
                      {branch}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            {targetType === "MENTOR_GROUP" && isAdmin ? (
              <label className="space-y-1 text-sm">
                <span>Mentor</span>
                <NativeSelect
                  className={selectClass}
                  value={form.watch("targetIds")[0] ?? ""}
                  onChange={(event) => form.setValue("targetIds", event.target.value ? [event.target.value] : [])}
                >
                  <option value="">Select a mentor</option>
                  {mentors.map((mentor) => (
                    <option key={mentor.id} value={mentor.id}>
                      {mentor.name}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            ) : null}
            {targetType === "MENTOR_GROUP" && !isAdmin ? (
              <p className="text-sm text-muted-foreground">This goes to every student currently assigned to you.</p>
            ) : null}
            {targetType === "INDIVIDUAL" ? (
              <fieldset className="space-y-1 text-sm">
                <legend>Students</legend>
                {students.length === 0 ? <p className="text-muted-foreground">No students to choose.</p> : null}
                {students.map((student) => (
                  <label key={student.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.watch("targetIds").includes(student.id)}
                      onChange={(event) => {
                        const current = form.getValues("targetIds");
                        form.setValue(
                          "targetIds",
                          event.target.checked ? [...current, student.id] : current.filter((id) => id !== student.id),
                        );
                      }}
                    />
                    {student.name}
                  </label>
                ))}
              </fieldset>
            ) : null}
            <label className="space-y-1 text-sm">
              <span>Language</span>
              <Input
                placeholder="Optional, for a coding task"
                value={form.watch("language") ?? ""}
                onChange={(event) => form.setValue("language", event.target.value.trim() === "" ? null : event.target.value)}
              />
            </label>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm">Test cases</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => tests.append({ name: "", input: "", expectedOutput: "", hidden: false })}
                >
                  Add test case
                </Button>
              </div>
              {tests.fields.map((field, index) => (
                <div key={field.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-2">
                  <Input placeholder="Name" {...form.register(`testCases.${index}.name`)} />
                  <Input placeholder="Input" {...form.register(`testCases.${index}.input`)} />
                  <Input placeholder="Expected output" {...form.register(`testCases.${index}.expectedOutput`)} />
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" {...form.register(`testCases.${index}.hidden`)} />
                    Hidden
                  </label>
                </div>
              ))}
            </div>
            {formError(form.formState.errors) ? <p className="text-sm text-destructive">{formError(form.formState.errors)}</p> : null}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setComposing(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Saving…" : "Save draft"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
