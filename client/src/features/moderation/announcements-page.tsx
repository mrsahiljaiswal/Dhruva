import { BRANCHES, type AnnouncementAudience } from "@dhruva/shared";
import { CalendarClock, Megaphone, Plus, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Spinner } from "@/components/states/spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { selectClass, textareaClass } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { PageHero, heroButton } from "@/components/ui/page-hero";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/auth-context";
import { timeAgo } from "@/lib/time";
import { ApiError, createAnnouncement, listAnnouncements, updateAnnouncement } from "./api";
import { useLiveRefresh } from "@/lib/live";

function toIso(value: string): string | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed.toISOString();
}

const AUDIENCE_LABEL: Record<AnnouncementAudience, string> = {
  ALL: "Everyone",
  COHORT: "Cohort",
  BRANCH: "Branch",
  MENTOR_GROUP: "Mentor group",
};

const STATUS_TONE: Record<string, string> = {
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  SCHEDULED: "border-sky-200 bg-sky-50 text-sky-800",
  EXPIRED: "bg-muted text-muted-foreground",
};

export function AnnouncementsPage() {
  const { user, listCohorts, listPeople } = useAuth();
  const [rows, setRows] = useState<Awaited<ReturnType<typeof listAnnouncements>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<AnnouncementAudience>("ALL");
  const [targets, setTargets] = useState<string[]>([]);
  const [publishAt, setPublishAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [cohorts, setCohorts] = useState<{ id: string; name: string }[]>([]);
  const [mentors, setMentors] = useState<{ id: string; name: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [composing, setComposing] = useState(false);
  const isAdmin = user?.role === "ADMIN";

  async function reload() {
    const next = await listAnnouncements();
    setRows(next);
  }
  useLiveRefresh(() => void reload().catch(() => undefined));

  useEffect(() => {
    void reload().catch((caught: unknown) => {
      setError(caught instanceof ApiError ? caught.message : "Announcements could not be loaded.");
    });
  }, []);

  useEffect(() => {
    if (user?.role !== "ADMIN") {
      return;
    }
    void listCohorts()
      .then((items) => setCohorts(Array.isArray(items) ? items : []))
      .catch(() => setCohorts([]));
    void listPeople("MENTOR")
      .then((items) => setMentors(items.filter((person) => person.status !== "DEACTIVATED").map((person) => ({ id: person.id, name: person.name }))))
      .catch(() => setMentors([]));
  }, [user?.role, listCohorts, listPeople]);

  function toggle(id: string) {
    setTargets((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function publish(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await createAnnouncement({
        title,
        body,
        audience,
        targetIds: audience === "ALL" ? [] : targets,
        publishAt: toIso(publishAt),
        expiresAt: toIso(expiresAt) ?? null,
      });
      setTitle("");
      setBody("");
      setTargets([]);
      setPublishAt("");
      setExpiresAt("");
      setComposing(false);
      toast.success("The announcement was saved.");
      await reload();
    } catch (caught: unknown) {
      setFormError(caught instanceof ApiError ? caught.message : "The announcement could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function expire(id: string) {
    setError(null);
    try {
      await updateAnnouncement(id, { expireNow: true });
      toast.success("The announcement was expired.");
      await reload();
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : "The announcement could not be expired.");
    }
  }

  if (error && !rows) {
    return <ErrorState title="Announcements could not be opened" description={error} />;
  }
  if (!rows) {
    return <Spinner />;
  }

  const choices =
    audience === "COHORT"
      ? cohorts
      : audience === "MENTOR_GROUP"
        ? mentors
        : audience === "BRANCH"
          ? BRANCHES.map((branch) => ({ id: branch, name: branch }))
          : [];

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ wall --broadcast"
        title="Announcements"
        description="Messages published to you, a cohort, a branch, or a mentor group."
        actions={
          isAdmin ? (
            <Button type="button" className={heroButton} onClick={() => setComposing(true)}>
              <Plus className="h-4 w-4" aria-hidden />
              New announcement
            </Button>
          ) : null
        }
      />
      {error ? <ErrorState title="Something went wrong" description={error} /> : null}

      {rows.length === 0 ? (
        <EmptyState
          title="No announcements"
          description="Nothing is published for you right now."
          action={
            isAdmin ? (
              <Button type="button" onClick={() => setComposing(true)}>
                <Plus className="h-4 w-4" aria-hidden />
                New announcement
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => (
            <li key={row.id} className="animate-rise rounded-2xl border bg-card p-5 shadow-card">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Megaphone className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-xl font-semibold">{row.title}</h3>
                    <Badge className={STATUS_TONE[row.status] ?? ""}>{row.status.charAt(0) + row.status.slice(1).toLowerCase()}</Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                      <Users className="h-3.5 w-3.5" aria-hidden />
                      {AUDIENCE_LABEL[row.audience] ?? row.audience}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1" title={new Date(row.publishAt).toLocaleString()}>
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                      {timeAgo(row.publishAt)}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{row.body}</p>
                  {isAdmin && row.status !== "EXPIRED" ? (
                    <Button type="button" size="sm" variant="outline" className="mt-4" onClick={() => void expire(row.id)}>
                      Expire now
                    </Button>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {isAdmin ? (
        <Dialog open={composing} onOpenChange={setComposing}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <p className="font-mono text-xs text-primary">echo "..." | wall</p>
              <DialogTitle>New announcement</DialogTitle>
              <p className="text-sm text-muted-foreground">Publish it now, or set a time. It leaves the list after it expires.</p>
            </DialogHeader>
            <form className="space-y-3" onSubmit={(event) => void publish(event)}>
              <label className="block space-y-1 text-sm">
                <span>Title</span>
                <Input aria-label="Title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Lab moves to Block C" required />
              </label>
              <label className="block space-y-1 text-sm">
                <span>Message</span>
                <textarea
                  aria-label="Announcement"
                  className={textareaClass}
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  placeholder="What people should know"
                  required
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span>Audience</span>
                <NativeSelect
                  aria-label="Audience"
                  className={selectClass}
                  value={audience}
                  onChange={(event) => {
                    setAudience(event.target.value as AnnouncementAudience);
                    setTargets([]);
                  }}
                >
                  <option value="ALL">Everyone</option>
                  <option value="COHORT">Cohort</option>
                  <option value="BRANCH">Branch</option>
                  <option value="MENTOR_GROUP">Mentor group</option>
                </NativeSelect>
              </label>
              {choices.length > 0 ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm">Who should see it</legend>
                  <div className="flex flex-wrap gap-2">
                    {choices.map((choice) => (
                      <label
                        key={choice.id}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-sm transition-colors hover:border-primary/40 has-[:checked]:border-primary/40 has-[:checked]:bg-primary/10 has-[:checked]:text-primary"
                      >
                        <input type="checkbox" className="sr-only" checked={targets.includes(choice.id)} onChange={() => toggle(choice.id)} />
                        {choice.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span>Publish at</span>
                  <Input aria-label="Publish at" type="datetime-local" value={publishAt} onChange={(event) => setPublishAt(event.target.value)} />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Expires at</span>
                  <Input aria-label="Expires at" type="datetime-local" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
                </label>
              </div>
              {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setComposing(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving" : "Save announcement"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
    </section>
  );
}
