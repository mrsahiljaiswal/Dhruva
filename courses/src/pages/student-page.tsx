import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { useCatalog } from "@/catalog/catalog-context";
import { ResourceLine } from "@/components/link-preview";
import { Meter } from "@/components/meter";
import { SolvedCounts } from "@/components/solved-counts";
import { StatusBadge } from "@/components/status-control";
import { Button, Notice, TextArea } from "@/components/ui";
import { itemKey, languages, statusFor, summarize, tracksFor } from "@/content/catalog";
import { assignTrack, inviteUrl, refreshInviteLink, saveAdminNote } from "@/data/course";
import { previewAdminNote, previewAssign } from "@/data/preview";
import type { Person, ProgressRecord, Resource, ResourceKind } from "@/domain";
import { cn } from "@/lib/cn";
import { displayName, formatDay, formatWhen } from "@/lib/format";

const field = "mt-1.5 w-full max-w-xs rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground";

export function StudentPage() {
  const { studentId } = useParams();
  const { loadRoster, preview, refreshStats } = useAuth();
  const { library, libraryItems } = useCatalog();
  const [student, setStudent] = useState<Person | null | undefined>(undefined);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function apply(roster: Awaited<ReturnType<typeof loadRoster>>) {
    const found = roster.people.find((person) => person.id === studentId) ?? null;
    setStudent(found);
    setProgress(roster.progress.filter((row) => row.userId === studentId));
    setNote(found ? (roster.notes[found.id] ?? "") : "");
  }

  useEffect(() => {
    let active = true;
    loadRoster()
      .then((roster) => {
        if (!active) return;
        apply(roster);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Could not load this student.");
        setStudent(null);
      });
    return () => {
      active = false;
    };
  }, [loadRoster, studentId]);

  if (student === undefined) return <p className="font-mono text-xs text-muted-foreground">loading…</p>;
  const tracks = student ? tracksFor(library, student.assignedTrack) : [];
  const scoped = libraryItems.filter((item) => tracks.some((cohort) => cohort.slug === item.cohortSlug));
  const summary = summarize(progress, scoped);

  async function onTrack(track: string) {
    if (!student) return;
    setPending(true);
    setError(null);
    setSaved(null);
    const next = track || null;
    try {
      if (preview) previewAssign(student.id, next);
      else await assignTrack(student.id, next);
      const roster = await loadRoster();
      apply(roster);
      setSaved("Track saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the track.");
    } finally {
      setPending(false);
    }
  }

  async function onNote() {
    if (!student) return;
    setPending(true);
    setError(null);
    setSaved(null);
    try {
      if (preview) previewAdminNote(student.id, note);
      else await saveAdminNote(student.id, note);
      setSaved("Note saved. Students cannot see it.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the note.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <Link className="font-mono text-xs text-primary" to="/admin">
          ../roster
        </Link>
        {error ? <div className="mt-4"><Notice tone="error">{error}</Notice></div> : null}
        {saved ? <div className="mt-4"><Notice tone="ok">{saved}</Notice></div> : null}
        {student ? (
          <>
            <div className="mt-3 flex items-center gap-4">
              {student.avatarUrl ? (
                <img src={student.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover ring-1 ring-border" />
              ) : null}
              <div>
                <h1 className="flex items-center gap-2 text-4xl font-semibold tracking-tight">
                  <span
                    className={cn("inline-block h-3 w-3 rounded-full", student.hasSignedIn ? "bg-emerald-500" : "bg-amber-400")}
                    title={student.hasSignedIn ? "Signed in" : "Invited, has not signed in"}
                  />
                  {displayName(student)}
                </h1>
                <p className="mt-2 font-mono text-xs text-muted-foreground">{student.email}</p>
              </div>
            </div>
            <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-muted-foreground">
              {student.birthday ? <div>Birthday {formatDay(student.birthday)}</div> : null}
              {student.linkedinUrl ? (
                <a className="text-primary" href={student.linkedinUrl} target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              ) : null}
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <SolvedCounts person={student} />
              <Button
                type="button"
                variant="subtle"
                disabled={pending || (!student.leetcodeUrl && !student.gfgUrl && !student.hackerrankUrl)}
                onClick={() => {
                  setPending(true);
                  setError(null);
                  setSaved(null);
                  void refreshStats(student.id)
                    .then(async (note) => {
                      if (note) setError(note);
                      else setSaved("Solved counts updated.");
                      const roster = await loadRoster();
                      apply(roster);
                    })
                    .catch((reason: unknown) => {
                      setError(reason instanceof Error ? reason.message : "Could not refresh counts.");
                    })
                    .finally(() => setPending(false));
                }}
              >
                refresh counts
              </Button>
            </div>
            <label className="mt-5 block">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Starting language</span>
              <select className={field} value={student.assignedTrack ?? ""} disabled={pending} onChange={(event) => void onTrack(event.target.value)}>
                <option value="">They have not chosen</option>
                {languages.map((language) => (
                  <option key={language.slug} value={language.slug}>
                    {language.title}
                  </option>
                ))}
              </select>
            </label>
            {student.hasSignedIn ? null : (
              <div className="mt-4">
                <Button
                  type="button"
                  variant="subtle"
                  disabled={pending}
                  onClick={() => {
                    setPending(true);
                    setError(null);
                    setSaved(null);
                    const finish = (url: string, note: string) => {
                      void navigator.clipboard.writeText(url);
                      setSaved(note);
                    };
                    if (preview) {
                      finish(inviteUrl(`preview-${student.id}`), "Preview link copied. A live link needs Supabase.");
                      setPending(false);
                      return;
                    }
                    void refreshInviteLink(student.id)
                      .then((issued) => finish(inviteUrl(issued.token), `Invite link copied. It works for 14 days. ${inviteUrl(issued.token)}`))
                      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not copy the invite link."))
                      .finally(() => setPending(false));
                  }}
                >
                  copy invite link
                </Button>
              </div>
            )}
            <div className="mt-5 max-w-md rounded-lg border border-border bg-panel p-4">
              <Meter done={summary.completed} total={summary.total} />
            </div>
            <div className="mt-5 max-w-xl space-y-3">
              <TextArea label="Admin note" rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
              <Button type="button" variant="subtle" disabled={pending} onClick={() => void onNote()}>
                save note
              </Button>
            </div>
          </>
        ) : (
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">That student is not on the roster</h1>
        )}
      </div>
      {student
        ? tracks.map((cohort) => (
            <section key={cohort.slug} className="overflow-hidden rounded-lg border border-border bg-panel">
              <div className="border-b border-border px-4 py-3">
                <p className="font-mono text-[11px] text-primary">{cohort.file}</p>
                <h2 className="text-xl font-semibold tracking-tight">{cohort.title}</h2>
              </div>
              <div className="space-y-5 p-4">
                {[
                  ...(cohort.video ? [{ title: "Recommended video", slug: "start", resources: [{ ...cohort.video, kind: "video" as const }] }] : []),
                  ...cohort.topics.map((topic) => ({
                    title: topic.title,
                    slug: topic.slug,
                    resources: [
                      ...topic.videos.map((resource) => ({ ...resource, kind: "video" as const })),
                      ...topic.articles.map((resource) => ({ ...resource, kind: "article" as const })),
                      ...topic.questions.map((resource) => ({ ...resource, kind: "question" as const })),
                    ],
                  })),
                ].map((topic) => (
                  <div key={topic.slug} className="space-y-2">
                    <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{topic.title}</h3>
                    <ul className="space-y-2">
                      {topic.resources.map((item) => {
                        const key = itemKey(cohort.slug, topic.slug, item.kind, item.slug);
                        const row = progress.find((entry) => entry.itemKey === key);
                        return (
                          <ItemRow key={key} item={item} when={row ? formatWhen(row.updatedAt) : null} status={statusFor(progress, key)} />
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))
        : null}
    </div>
  );
}

function ItemRow({
  item,
  when,
  status,
}: {
  item: Resource & { kind: ResourceKind };
  when: string | null;
  status: ReturnType<typeof statusFor>;
}) {
  return (
    <li className="flex flex-col gap-2 rounded-md border border-border bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <ResourceLine
        title={item.title}
        url={item.url}
        source={item.source}
        kind={item.kind}
        minutes={item.minutes}
        difficulty={item.difficulty}
      />
      <span className="flex items-center gap-3">
        {when ? <span className="font-mono text-[11px] text-muted-foreground">{when}</span> : null}
        <StatusBadge status={status} />
      </span>
    </li>
  );
}
