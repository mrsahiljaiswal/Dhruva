import { zodResolver } from "@hookform/resolvers/zod";
import { learningPathWriteSchema } from "@dhruva/shared";
import { Archive, CalendarDays, Plus, Route, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { selectClass } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { PageHero, heroButton } from "@/components/ui/page-hero";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/auth-context";
import { listResources } from "@/features/resources/api";
import { cn } from "@/lib/utils";
import { ApiError, archiveLearningPath, createLearningPath, listLearningPaths, publishLearningPath } from "./api";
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

type Summary = Awaited<ReturnType<typeof listLearningPaths>>[number];
type Status = Summary["status"];

const TAB_LABEL: Record<Status, string> = { DRAFT: "Drafts", PUBLISHED: "Published", ARCHIVED: "Archived" };
const BADGE_LABEL: Record<Status, string> = { DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" };
const BADGE_TONE: Record<Status, string> = {
  DRAFT: "border-amber-200 bg-amber-50 text-amber-800",
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  ARCHIVED: "bg-muted text-muted-foreground",
};

export function PathsPage() {
  const { listCohorts } = useAuth();
  const [rows, setRows] = useState<Summary[]>([]);
  const [cohorts, setCohorts] = useState<{ id: string; name: string }[]>([]);
  const [resources, setResources] = useState<{ id: string; title: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [view, setView] = useState<Status>("DRAFT");
  const form = useForm({
    resolver: zodResolver(learningPathWriteSchema),
    defaultValues: {
      title: "",
      description: "",
      cohortId: "",
      durationDays: 14,
      modules: [
        {
          order: 1,
          title: "Core",
          weeks: [
            {
              weekNumber: 1,
              title: "Week 1",
              days: [{ dayNumber: 1, title: "Day 1", items: [{ kind: "RESOURCE" as const, refId: "", required: true }] }],
            },
          ],
        },
      ],
    },
  });

  function reload() {
    void listLearningPaths()
      .then(setRows)
      .catch(() => setRows([]));
  }
  useLiveRefresh(reload);

  useEffect(() => {
    reload();
    void listCohorts()
      .then((result) => setCohorts(Array.isArray(result) ? result : []))
      .catch(() => setCohorts([]));
    void listResources({ status: "PUBLISHED" })
      .then((result) => setResources(result.data.map((row) => ({ id: row.id, title: row.title }))))
      .catch(() => setResources([]));
  }, [listCohorts]);

  const visible = rows.filter((row) => row.status === view);

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ cat roadmap.yml"
        title="Learning paths"
        description="Day 1 is the cohort start date. Students see that day’s reading on their dashboard."
        actions={
          <Button type="button" className={heroButton} onClick={() => setComposing(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            New path
          </Button>
        }
      />
      {error && !composing ? <p className="text-sm text-destructive">{error}</p> : null}

      <div role="tablist" aria-label="Path status" className="inline-flex rounded-full border bg-card p-1 shadow-sm">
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
            {TAB_LABEL[status]} <span className="ml-1 font-mono text-xs opacity-70">{rows.filter((row) => row.status === status).length}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={view === "DRAFT" ? "No draft paths" : view === "PUBLISHED" ? "Nothing published yet" : "Nothing archived"}
          description={view === "DRAFT" ? "Start a path with its first day. You can publish it for the cohort when it is ready." : "Paths move here as you publish or archive them."}
          action={
            view === "DRAFT" ? (
              <Button type="button" onClick={() => setComposing(true)}>
                <Plus className="h-4 w-4" aria-hidden />
                New path
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {visible.map((row) => (
            <li key={row.id} className="flex flex-col rounded-2xl border bg-card p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Route className="h-5 w-5" aria-hidden />
                </span>
                <Badge className={BADGE_TONE[row.status]}>{BADGE_LABEL[row.status]}</Badge>
              </div>
              <p className="mt-3 font-serif text-lg font-semibold">{row.title}</p>
              <p className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                {row.durationDays} days
              </p>
              <div className="mt-auto flex gap-2 pt-4">
                {row.status === "DRAFT" ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      void publishLearningPath(row.id, row.revision)
                        .then(() => {
                          toast.success(`Published “${row.title}”.`);
                          reload();
                        })
                        .catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : "Could not publish."));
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
                      void archiveLearningPath(row.id, row.revision)
                        .then(() => {
                          toast.success(`Archived “${row.title}”.`);
                          reload();
                        })
                        .catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : "Could not archive."));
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
      )}

      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <p className="font-mono text-xs text-primary">touch roadmap.yml</p>
            <DialogTitle>New path</DialogTitle>
            <p className="text-sm text-muted-foreground">This creates one module, one week, and the first day. Publish it for the cohort.</p>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={form.handleSubmit(async (values) => {
              setError(null);
              try {
                const created = await createLearningPath(values);
                toast.success(`Saved “${created.title}”. Publish it when the first day is ready.`);
                form.reset();
                setComposing(false);
                setView("DRAFT");
                reload();
              } catch (caught) {
                setError(caught instanceof ApiError ? caught.message : "Could not save the path.");
              }
            })}
          >
            <label className="space-y-1 text-sm">
              <span>Title</span>
              <Input {...form.register("title")} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Description</span>
              <Input {...form.register("description")} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span>Cohort</span>
                <NativeSelect className={selectClass} {...form.register("cohortId")}>
                  <option value="">Select a cohort</option>
                  {cohorts.map((cohort) => (
                    <option key={cohort.id} value={cohort.id}>
                      {cohort.name}
                    </option>
                  ))}
                </NativeSelect>
              </label>
              <label className="space-y-1 text-sm">
                <span>Length in days</span>
                <Input type="number" {...form.register("durationDays", { valueAsNumber: true })} />
              </label>
            </div>
            <label className="space-y-1 text-sm">
              <span>Day 1 title</span>
              <Input {...form.register("modules.0.weeks.0.days.0.title")} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Day 1 reading</span>
              <NativeSelect className={selectClass} {...form.register("modules.0.weeks.0.days.0.items.0.refId")}>
                <option value="">Select a resource</option>
                {resources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resource.title}
                  </option>
                ))}
              </NativeSelect>
            </label>
            {formError(form.formState.errors) ? <p className="text-sm text-destructive">{formError(form.formState.errors)}</p> : null}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setComposing(false)}>
                Cancel
              </Button>
              <Button type="submit">Save draft</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
