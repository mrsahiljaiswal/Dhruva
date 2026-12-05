import { zodResolver } from "@hookform/resolvers/zod";
import { BRANCHES, createCohortSchema, createUserSchema, type Role } from "@dhruva/shared";
import {
  ArrowLeftRight,
  BookOpen,
  CalendarRange,
  ClipboardList,
  Copy,
  FileUp,
  Link2,
  MoreHorizontal,
  Route,
  Search,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { ApiStatus } from "@/components/api-status";
import { EmptyState } from "@/components/states/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { selectClass } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { PageHero, heroButton, heroGhostButton } from "@/components/ui/page-hero";
import { Shortcut } from "@/components/ui/shortcut";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { AdminAnalyticsPanel } from "@/features/analytics/admin-analytics";
import { useAuth } from "@/features/auth/auth-context";
import { cn } from "@/lib/utils";
import { useLiveRefresh } from "@/lib/live";

type Person = Awaited<ReturnType<ReturnType<typeof useAuth>["listPeople"]>>[number];
type DialogKind = "invite" | "cohort" | "assign" | "move" | "import" | null;
type RoleFilter = "ALL" | Role;

const STATUS_STYLE: Record<Person["status"], string> = {
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-800",
  INVITED: "border-amber-200 bg-amber-50 text-amber-800",
  DEACTIVATED: "border-transparent bg-muted text-muted-foreground",
};

const STATUS_LABEL: Record<Person["status"], string> = { ACTIVE: "Active", INVITED: "Invited", DEACTIVATED: "Deactivated" };

const CAPABILITIES = [
  ["canCreateResources", "Resources"],
  ["canCreateAssessments", "Assessments"],
  ["canGradeAssessments", "Grading"],
] as const;

function roleLabel(role: string) {
  if (role === "ADMIN") return "Admin";
  if (role === "MENTOR") return "Mentor";
  return "Student";
}

const toggleClass =
  "inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 has-[:checked]:border-primary/30 has-[:checked]:bg-primary/10 has-[:checked]:text-primary";

export function AdminDashboard() {
  const {
    user,
    invite,
    listCohorts,
    createCohort,
    listPeople,
    assignMentor,
    reassignMentor,
    updatePerson,
    deactivatePerson,
    deletePerson,
    reactivatePerson,
    reinvitePerson,
    previewImport,
    commitImport,
  } = useAuth();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [issuedLinks, setIssuedLinks] = useState<Record<string, string>>({});
  const [dialogLink, setDialogLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [cohorts, setCohorts] = useState<{ id: string; name: string }[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [importPreview, setImportPreview] = useState<Awaited<ReturnType<typeof previewImport>> | null>(null);
  const [importLinks, setImportLinks] = useState<{ email: string; inviteUrl: string }[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  useLiveRefresh(() => setRefreshKey((value) => value + 1));
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const form = useForm({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: "", email: "", role: "MENTOR" as Role, branch: undefined, cohortId: undefined },
  });
  const cohortForm = useForm({
    resolver: zodResolver(createCohortSchema),
    defaultValues: { name: "", academicYear: "", startDate: "", endDate: "" },
  });
  const role = form.watch("role");
  const mentors = people.filter((person) => person.role === "MENTOR" && person.status !== "DEACTIVATED");
  const students = people.filter((person) => person.role === "STUDENT" && person.status !== "DEACTIVATED");

  useEffect(() => {
    void listCohorts()
      .then((rows) => setCohorts(Array.isArray(rows) ? rows : []))
      .catch(() => setCohorts([]));
    void listPeople()
      .then((rows) => setPeople(Array.isArray(rows) ? rows : []))
      .catch(() => setPeople([]));
  }, [listCohorts, listPeople, refreshKey]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return people.filter(
      (person) =>
        (roleFilter === "ALL" || person.role === roleFilter) &&
        (needle === "" || person.name.toLowerCase().includes(needle) || person.email.toLowerCase().includes(needle)),
    );
  }, [people, query, roleFilter]);

  function refresh() {
    setRefreshKey((value) => value + 1);
  }

  function open(kind: DialogKind) {
    setDialogError(null);
    setDialog(kind);
  }

  async function share(email: string, action: () => Promise<string | null>, fallback: string) {
    setError(null);
    try {
      const link = await action();
      if (link) {
        setIssuedLinks((current) => ({ ...current, [email]: link }));
        toast.success(`Email was not sent. The invite link for ${email} is on their row.`);
      } else {
        setIssuedLinks((current) => {
          if (!(email in current)) return current;
          const next = { ...current };
          delete next[email];
          return next;
        });
        toast.success(fallback);
      }
      refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That action failed.");
    }
  }

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ sudo dhruva status --all"
        title="Admin dashboard"
        description="Invite people, group students into a cohort, and choose who mentors them."
        actions={
          <>
            <Button type="button" variant="outline" className={heroGhostButton} onClick={() => open("import")}>
              <FileUp className="h-4 w-4" aria-hidden />
              Import CSV
            </Button>
            <Button type="button" variant="outline" className={heroGhostButton} onClick={() => open("cohort")}>
              <CalendarRange className="h-4 w-4" aria-hidden />
              New cohort
            </Button>
            <Button type="button" className={heroButton} onClick={() => open("invite")}>
              <UserPlus className="h-4 w-4" aria-hidden />
              Invite user
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-white/10 px-3 py-1 font-mono">{cohorts.length} cohorts</span>
          <span className="rounded-full bg-white/10 px-3 py-1 font-mono">{mentors.length} mentors</span>
          <span className="rounded-full bg-white/10 px-3 py-1 font-mono">{students.length} students</span>
          <span className="ml-auto">
            <ApiStatus />
          </span>
        </div>
      </PageHero>

      {error ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button type="button" onClick={() => open("assign")} className="text-left">
          <ShortcutCard icon={Users} title="Assign a mentor" hint="A student can have one active mentor" />
        </button>
        <button type="button" onClick={() => open("move")} className="text-left">
          <ShortcutCard icon={ArrowLeftRight} title="Move students" hint="End one assignment and start another" />
        </button>
        <Shortcut to="/admin/learning-paths" icon={Route} title="Learning paths" hint="Daily readings for a cohort" />
        <Shortcut to="/admin/assignments" icon={ClipboardList} title="Assignments" hint="Set work for a cohort or branch" />
      </div>

      <AdminAnalyticsPanel />

      <section className="rounded-2xl border bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl">People</h2>
            <p className="text-xs text-muted-foreground">Status, mentor permissions, and account actions.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <label htmlFor="people-search" className="sr-only">
              Search people
            </label>
            <Input
              id="people-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or email"
              className="pl-9"
            />
          </div>
        </div>
        <div role="tablist" aria-label="Role" className="mt-4 flex flex-wrap gap-2">
          {(["ALL", "STUDENT", "MENTOR", "ADMIN"] as const).map((item) => {
            const count = item === "ALL" ? people.length : people.filter((person) => person.role === item).length;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={roleFilter === item}
                onClick={() => setRoleFilter(item)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  roleFilter === item ? "border-transparent bg-[hsl(var(--ink))] text-white" : "bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {item === "ALL" ? "Everyone" : `${roleLabel(item)}s`} <span className="ml-1 font-mono text-xs opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        {people.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">No accounts yet. Send an invite to add the first one.</p>
        ) : visible.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">Nobody matches that search.</p>
        ) : (
          <ul className="mt-4 divide-y">
            {visible.map((person) => (
              <li key={person.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5">
                <Avatar name={person.name} className="h-10 w-10" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{person.name}</p>
                    <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                      {roleLabel(person.role)}
                    </span>
                    <Badge className={STATUS_STYLE[person.status] ?? ""}>{STATUS_LABEL[person.status] ?? person.status}</Badge>
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{person.email}</p>
                  {issuedLinks[person.email] ? <InviteLink url={issuedLinks[person.email]} /> : null}
                </div>
                {person.role === "MENTOR" ? (
                  <div className="flex flex-wrap gap-1.5" aria-label={`Permissions for ${person.name}`}>
                    {CAPABILITIES.map(([key, label]) => (
                      <label key={key} className={toggleClass}>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={Boolean(person.capabilities?.[key])}
                          onChange={(event) => {
                            const capabilities = {
                              canCreateResources: Boolean(person.capabilities?.canCreateResources),
                              canCreateAssessments: Boolean(person.capabilities?.canCreateAssessments),
                              canGradeAssessments: Boolean(person.capabilities?.canGradeAssessments),
                              [key]: event.target.checked,
                            };
                            void updatePerson(person.id, { capabilities })
                              .then(() => {
                                toast.success(`${label} ${event.target.checked ? "on" : "off"} for ${person.name}.`);
                                refresh();
                              })
                              .catch((caught: unknown) => {
                                setError(caught instanceof Error ? caught.message : "Could not save permissions.");
                              });
                          }}
                        />
                        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        {label}
                      </label>
                    ))}
                  </div>
                ) : null}
                <div className="flex items-center gap-2">
                  {person.status === "INVITED" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void share(person.email, () => reinvitePerson(person.id), `A new invite was sent to ${person.email}.`)}
                    >
                      Resend invite
                    </Button>
                  ) : null}
                  {person.status === "DEACTIVATED" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void share(person.email, () => reactivatePerson(person.id), `Invite email sent to ${person.email}.`)}
                    >
                      Reactivate
                    </Button>
                  ) : null}
                  {person.id !== user?.id && (person.status !== "DEACTIVATED" || person.role === "MENTOR" || person.role === "STUDENT") ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" size="icon" variant="ghost" aria-label={`Actions for ${person.name}`}>
                          <MoreHorizontal className="h-4 w-4" aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {person.status !== "DEACTIVATED" ? (
                          <DropdownMenuItem
                            className="text-rose-700 focus:bg-rose-50 focus:text-rose-700"
                            onSelect={() => {
                              if (!window.confirm(`Deactivate ${person.name}? They will be signed out and can be invited again later.`)) {
                                return;
                              }
                              void deactivatePerson(person.id)
                                .then(() => {
                                  toast.success(`${person.name} was deactivated.`);
                                  refresh();
                                })
                                .catch((caught: unknown) => {
                                  setError(caught instanceof Error ? caught.message : "Could not deactivate that account.");
                                });
                            }}
                          >
                            Deactivate
                          </DropdownMenuItem>
                        ) : null}
                        {person.role === "MENTOR" || person.role === "STUDENT" ? (
                          <DropdownMenuItem
                            className="text-rose-700 focus:bg-rose-50 focus:text-rose-700"
                            onSelect={() => {
                              if (
                                !window.confirm(
                                  `Delete ${person.name} permanently? This removes them from the database. Mentor links are ended. This cannot be undone.`,
                                )
                              ) {
                                return;
                              }
                              void deletePerson(person.id)
                                .then(() => {
                                  toast.success(`${person.name} was deleted.`);
                                  setIssuedLinks((current) => {
                                    if (!(person.email in current)) return current;
                                    const next = { ...current };
                                    delete next[person.email];
                                    return next;
                                  });
                                  refresh();
                                })
                                .catch((caught: unknown) => {
                                  setError(caught instanceof Error ? caught.message : "Could not delete that account.");
                                });
                            }}
                          >
                            Delete
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl">Cohorts</h2>
            <p className="text-xs text-muted-foreground">A cohort is the class a student belongs to.</p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => open("cohort")}>
            <CalendarRange className="h-4 w-4" aria-hidden />
            New cohort
          </Button>
        </div>
        {cohorts.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No cohorts yet" description="Create the first cohort, then invite students into it." />
          </div>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cohorts.map((cohort) => (
              <li key={cohort.id} className="flex items-center gap-3 rounded-xl border bg-background p-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
                  <CalendarRange className="h-4 w-4" aria-hidden />
                </span>
                <span className="font-medium">{cohort.name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border bg-card p-5 shadow-card">
        <h2 className="text-2xl">Setup</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <button type="button" onClick={() => open("invite")} className="text-left">
            <ShortcutCard icon={UserPlus} title="Accounts" hint="Invite from this page" />
          </button>
          <button type="button" onClick={() => open("assign")} className="text-left">
            <ShortcutCard icon={Users} title="Mentor allocation" hint="Assign from this page" />
          </button>
          <Shortcut to="/admin/learning-paths" icon={Route} title="Learning paths" hint="Open paths" />
          <Shortcut to="/admin/resources" icon={BookOpen} title="Resources" hint="Open the library" />
          <Shortcut to="/admin/settings" icon={Settings} title="Settings" hint="Messaging and thresholds" />
        </div>
      </section>

      <Dialog
        open={dialog === "invite"}
        onOpenChange={(value) => {
          if (!value) setDialogLink(null);
          setDialog(value ? "invite" : null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <p className="font-mono text-xs text-primary">useradd --send-invite</p>
            <DialogTitle>Invite a user</DialogTitle>
            <p className="text-sm text-muted-foreground">
              They receive an email and choose their own password. If the email cannot be sent, the invite link stays in this dialog.
            </p>
          </DialogHeader>
          {dialogLink ? (
            <div className="space-y-3">
              <InviteLink url={dialogLink} />
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() => {
                    setDialog(null);
                  }}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : (
          <form
            className="grid gap-3"
            onSubmit={form.handleSubmit(async (values) => {
              setDialogError(null);
              try {
                const link = await invite({
                  name: values.name,
                  email: values.email,
                  role: values.role,
                  branch: values.role === "STUDENT" ? values.branch : undefined,
                  cohortId: values.role === "STUDENT" ? values.cohortId : undefined,
                });
                form.reset({ name: "", email: "", role: "MENTOR", branch: undefined, cohortId: undefined });
                refresh();
                if (link) {
                  setIssuedLinks((current) => ({ ...current, [values.email]: link }));
                  setDialogLink(link);
                  return;
                }
                toast.success(`Invite email sent to ${values.email}.`);
                setDialog(null);
              } catch (caught) {
                setDialogError(caught instanceof Error ? caught.message : "Invite failed.");
              }
            })}
          >
            <label className="space-y-1 text-sm">
              <span>Name</span>
              <Input {...form.register("name")} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Email</span>
              <Input type="email" {...form.register("email")} />
            </label>
            <label className="space-y-1 text-sm">
              <span>Role</span>
              <NativeSelect className={selectClass} {...form.register("role")}>
                <option value="MENTOR">Mentor</option>
                <option value="STUDENT">Student</option>
                <option value="ADMIN">Admin</option>
              </NativeSelect>
            </label>
            {role === "STUDENT" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span>Branch</span>
                  <NativeSelect className={selectClass} {...form.register("branch")}>
                    <option value="">Select a branch</option>
                    {BRANCHES.map((branch) => (
                      <option key={branch} value={branch}>
                        {branch}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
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
              </div>
            ) : null}
            {dialogError ? (
              <p className="text-sm text-destructive" role="alert">
                {dialogError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Sending…" : "Send invite"}
              </Button>
            </div>
          </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "cohort"} onOpenChange={(value) => setDialog(value ? "cohort" : null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <p className="font-mono text-xs text-primary">mkdir cohorts/new</p>
            <DialogTitle>New cohort</DialogTitle>
            <p className="text-sm text-muted-foreground">A cohort is the class a student belongs to.</p>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={cohortForm.handleSubmit(async (values) => {
              setDialogError(null);
              try {
                await createCohort(values);
                setCohorts(await listCohorts().catch(() => []));
                toast.success(`Created ${values.name}.`);
                cohortForm.reset();
                setDialog(null);
                refresh();
              } catch (caught) {
                setDialogError(caught instanceof Error ? caught.message : "Could not create the cohort.");
              }
            })}
          >
            <label className="space-y-1 text-sm">
              <span>Name</span>
              <Input {...cohortForm.register("name")} placeholder="2026 First Year" />
            </label>
            <label className="space-y-1 text-sm">
              <span>Academic year</span>
              <Input {...cohortForm.register("academicYear")} placeholder="2026-27" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-sm">
                <span>Start</span>
                <Input type="date" {...cohortForm.register("startDate")} />
              </label>
              <label className="space-y-1 text-sm">
                <span>End</span>
                <Input type="date" {...cohortForm.register("endDate")} />
              </label>
            </div>
            {dialogError ? (
              <p className="text-sm text-destructive" role="alert">
                {dialogError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button type="submit">Create cohort</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "assign" || dialog === "move"} onOpenChange={(value) => (value ? null : setDialog(null))}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <p className="font-mono text-xs text-primary">{dialog === "move" ? "git mv students mentor" : "git add students mentor"}</p>
            <DialogTitle>{dialog === "move" ? "Move to another mentor" : "Assign a mentor"}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              {dialog === "move" ? "The previous assignment ends and the new one starts." : "A student can have one active mentor."}
            </p>
          </DialogHeader>
          <MentorForm
            mentors={mentors}
            students={students}
            submitLabel={dialog === "move" ? "Move" : "Assign"}
            error={dialogError}
            onCancel={() => setDialog(null)}
            onSubmit={async (mentorId, studentIds) => {
              setDialogError(null);
              try {
                if (dialog === "move") {
                  await reassignMentor(mentorId, studentIds);
                  toast.success("Students moved.");
                } else {
                  await assignMentor(mentorId, studentIds);
                  toast.success("Mentor assigned.");
                }
                setDialog(null);
                refresh();
              } catch (caught) {
                setDialogError(
                  caught instanceof Error ? caught.message : dialog === "move" ? "Could not move those students." : "Could not assign the mentor.",
                );
              }
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === "import"}
        onOpenChange={(value) => {
          if (!value) setImportLinks([]);
          setDialog(value ? "import" : null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <p className="font-mono text-xs text-primary">cat people.csv | dhruva import</p>
            <DialogTitle>Import from a spreadsheet</DialogTitle>
            <p className="text-sm text-muted-foreground">Columns: Name, Email, Branch, Cohort, Role. Invalid rows are skipped.</p>
          </DialogHeader>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed bg-muted/40 px-6 py-8 text-center text-sm transition-colors hover:border-primary/40 hover:bg-primary/5">
            <FileUp className="h-7 w-7 text-primary" aria-hidden />
            <span className="font-semibold">Choose a CSV file</span>
            <span className="text-xs text-muted-foreground">You will see a preview before anything is created.</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                void file.text().then(async (csv) => {
                  setDialogError(null);
                  try {
                    setImportPreview(await previewImport(csv));
                  } catch (caught) {
                    setDialogError(caught instanceof Error ? caught.message : "Could not read that file.");
                  }
                });
              }}
            />
          </label>
          {importPreview ? (
            <div className="space-y-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Line</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Result</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {importPreview.rows.map((row) => (
                    <TableRow key={row.line}>
                      <TableCell className="font-mono text-xs">{row.line}</TableCell>
                      <TableCell>{row.email || "—"}</TableCell>
                      <TableCell>
                        {row.errors.length === 0 ? (
                          <Badge className="border-emerald-200 bg-emerald-50 text-emerald-800">Ready</Badge>
                        ) : (
                          <span className="text-xs text-rose-700">{row.errors.join(" ")}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() => {
                    void commitImport(importPreview.previewId)
                      .then((result) => {
                        const links = result.invites.filter((item) => item.inviteUrl);
                        toast.success(`Created ${result.created} account${result.created === 1 ? "" : "s"}.`);
                        setImportPreview(null);
                        refresh();
                        if (links.length > 0) {
                          setImportLinks(links);
                          setIssuedLinks((current) => {
                            const next = { ...current };
                            for (const item of links) next[item.email] = item.inviteUrl;
                            return next;
                          });
                          return;
                        }
                        setDialog(null);
                      })
                      .catch((caught: unknown) => {
                        setDialogError(caught instanceof Error ? caught.message : "Import failed.");
                      });
                  }}
                >
                  Create valid accounts
                </Button>
              </div>
            </div>
          ) : null}
          {importLinks.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Email was not sent. Share each invite link so they can create a password.</p>
              {importLinks.map((item) => (
                <div key={item.email} className="space-y-2">
                  <p className="text-sm font-medium">{item.email}</p>
                  <InviteLink url={item.inviteUrl} />
                </div>
              ))}
              <div className="flex justify-end">
                <Button type="button" onClick={() => setDialog(null)}>
                  Done
                </Button>
              </div>
            </div>
          ) : null}
          {dialogError ? (
            <p className="text-sm text-destructive" role="alert">
              {dialogError}
            </p>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function InviteLink({ url }: { url: string }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
      <Link2 className="h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        Email was not sent. Share this link:{" "}
        <a className="break-all font-mono text-xs underline" href={url}>
          {url}
        </a>
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => void navigator.clipboard?.writeText(url).then(() => toast.success("Invite link copied."))}
      >
        <Copy className="h-4 w-4" aria-hidden />
        Copy link
      </Button>
    </div>
  );
}

function ShortcutCard({ icon: Icon, title, hint }: { icon: typeof Users; title: string; hint: string }) {
  return (
    <span className="group flex h-full items-center gap-3 rounded-2xl border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/40">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </span>
  );
}

function MentorForm({
  mentors,
  students,
  submitLabel,
  error,
  onCancel,
  onSubmit,
}: {
  mentors: { id: string; name: string }[];
  students: { id: string; name: string; email?: string }[];
  submitLabel: string;
  error: string | null;
  onCancel: () => void;
  onSubmit: (mentorId: string, studentIds: string[]) => Promise<void>;
}) {
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const mentorId = String(data.get("mentorId") ?? "");
        const studentIds = data.getAll("studentId").map(String);
        void onSubmit(mentorId, studentIds);
      }}
    >
      <label className="space-y-1 text-sm">
        <span>Mentor</span>
        <NativeSelect className={selectClass} name="mentorId" defaultValue="">
          <option value="">Select a mentor</option>
          {mentors.map((mentor) => (
            <option key={mentor.id} value={mentor.id}>
              {mentor.name}
            </option>
          ))}
        </NativeSelect>
      </label>
      <fieldset className="space-y-2 text-sm">
        <legend className="mb-2">Students</legend>
        {students.length === 0 ? <p className="text-muted-foreground">No students yet.</p> : null}
        <div className="grid gap-2 sm:grid-cols-2">
          {students.map((student) => (
            <label
              key={student.id}
              className="flex cursor-pointer items-center gap-3 rounded-xl border bg-background px-3 py-2.5 transition-colors hover:border-primary/40 has-[:checked]:border-primary/40 has-[:checked]:bg-primary/5"
            >
              <input type="checkbox" name="studentId" value={student.id} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              <Avatar name={student.name} className="h-7 w-7 text-xs" />
              <span className="font-medium">{student.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
