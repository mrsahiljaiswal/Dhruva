import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { useCatalog } from "@/catalog/catalog-context";
import { Meter } from "@/components/meter";
import { SolvedCounts } from "@/components/solved-counts";
import { Button, Notice, TextField } from "@/components/ui";
import { languages, summarize, tracksFor } from "@/content/catalog";
import { inviteStudent, inviteUrl, refreshInviteLink } from "@/data/course";
import { previewInvite } from "@/data/preview";
import { emptyProfile, type Person, type ProgressRecord } from "@/domain";
import { cn } from "@/lib/cn";
import { downloadCsv } from "@/lib/csv";
import { displayName, formatWhen, latestUpdate } from "@/lib/format";

const field = "w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground";

export function AdminPage() {
  const { loadRoster, preview } = useAuth();
  const { library, libraryItems, notice } = useCatalog();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [schemaNote, setSchemaNote] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [linkNote, setLinkNote] = useState<string | null>(null);

  function reload() {
    return loadRoster()
      .then((roster) => {
        setPeople(roster.people);
        setProgress(roster.progress);
        setNotes(roster.notes);
        setSchemaNote(roster.schemaNote);
        setError(null);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Could not load students.");
        setPeople([]);
      });
  }

  useEffect(() => {
    let active = true;
    loadRoster()
      .then((roster) => {
        if (!active) return;
        setPeople(roster.people);
        setProgress(roster.progress);
        setNotes(roster.notes);
        setSchemaNote(roster.schemaNote);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Could not load students.");
        setPeople([]);
      });
    return () => {
      active = false;
    };
  }, [loadRoster]);

  const roster = people ?? [];
  const started = roster.filter((student) => progress.some((row) => row.userId === student.id)).length;

  function scopeFor(student: Person) {
    const visible = tracksFor(library, student.assignedTrack);
    return libraryItems.filter((item) => visible.some((cohort) => cohort.slug === item.cohortSlug));
  }

  async function copyInvite(student: Person) {
    setError(null);
    setLinkNote(null);
    try {
      if (preview) {
        const url = inviteUrl(`preview-${student.id}`);
        await navigator.clipboard.writeText(url);
        setLinkNote(`Preview only. A live link needs Supabase. ${url}`);
        return;
      }
      const issued = await refreshInviteLink(student.id);
      const url = inviteUrl(issued.token);
      await navigator.clipboard.writeText(url);
      setLinkNote(`Copied a 14-day invite link for ${issued.email}. ${url}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not copy the invite link.");
    }
  }

  function exportRoster() {
    const rows = [
      ["name", "email", "signed in", "leetcode", "gfg", "hackerrank", "done", "wip", "last active"],
      ...roster.map((student) => {
        const rowsForStudent = progress.filter((row) => row.userId === student.id);
        const summary = summarize(rowsForStudent, scopeFor(student));
        const last = latestUpdate(rowsForStudent.map((row) => row.updatedAt));
        return [
          displayName(student),
          student.email,
          student.hasSignedIn ? "yes" : "no",
          student.leetcodeSolved === null ? "" : String(student.leetcodeSolved),
          student.gfgSolved === null ? "" : String(student.gfgSolved),
          student.hackerrankSolved === null ? "" : String(student.hackerrankSolved),
          String(summary.completed),
          String(summary.inProgress),
          last ? formatWhen(last) : "",
        ];
      }),
    ];
    downloadCsv("roster.csv", rows);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">// roster</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Students</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Add a student with a name, email, and a password you choose. They sign in with those, then pick their own password. A yellow dot means they have not signed in yet.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="subtle" type="button" onClick={exportRoster} disabled={people === null || roster.length === 0}>
            export.csv
          </Button>
          <Button type="button" onClick={() => setInviting((open) => !open)}>
            {inviting ? "close" : "invite student"}
          </Button>
        </div>
      </div>

      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {schemaNote ? <Notice tone="error">{schemaNote}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      {linkNote ? <Notice tone="ok">{linkNote}</Notice> : null}
      {inviting ? (
        <InviteForm
          preview={preview}
          onDone={() => {
            setInviting(false);
            void reload();
          }}
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="students.len" value={people === null ? "—" : String(roster.length)} />
        <Stat label="started" value={people === null ? "—" : String(started)} />
        <Stat label="visible links" value={String(libraryItems.length)} />
      </div>

      {people === null ? <p className="font-mono text-xs text-muted-foreground">loading roster…</p> : null}
      {people && people.length === 0 && !error ? (
        <p className="rounded-lg border border-dashed border-border bg-panel p-8 text-sm text-muted-foreground">No students yet. Invite one to put them on this roster.</p>
      ) : null}
      {people && people.length > 0 ? (
        <ul className="grid gap-3">
          {people.map((student) => {
            const rows = progress.filter((row) => row.userId === student.id);
            const summary = summarize(rows, scopeFor(student));
            const last = latestUpdate(rows.map((row) => row.updatedAt));
            const name = displayName(student);
            const language = languages.find((entry) => entry.slug === student.assignedTrack);
            return (
              <li key={student.id} className="rounded-lg border border-border bg-panel transition hover:border-primary/40">
                <Link
                  to={`/admin/students/${student.id}`}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
                >
                  {student.avatarUrl ? (
                    <img src={student.avatarUrl} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-border" />
                  ) : (
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-md border border-primary/30 bg-primary/10 font-mono text-xs font-medium text-primary">
                      {initials(name)}
                    </span>
                  )}
                  <span className="min-w-0 sm:w-56">
                    <span className="flex items-center gap-2">
                      {schemaNote ? null : <Presence signedIn={student.hasSignedIn} />}
                      <span className="truncate font-semibold">{name}</span>
                    </span>
                    <span className="block truncate font-mono text-xs text-muted-foreground">{student.email}</span>
                    <span className="mt-1 block font-mono text-[11px] text-primary">{language ? language.file : "no language yet"}</span>
                  </span>
                  <span className="min-w-0 flex-1 space-y-2">
                    <Meter done={summary.completed} total={summary.total} />
                    <SolvedCounts person={student} linked={false} />
                    {summary.inProgress > 0 ? (
                      <span className="mt-2 block font-mono text-[11px] text-amber-700 dark:text-amber-300">{summary.inProgress} wip</span>
                    ) : null}
                    {notes[student.id] ? <span className="mt-2 block truncate text-xs text-muted-foreground">{notes[student.id]}</span> : null}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground sm:text-right">{last ? formatWhen(last) : "todo"}</span>
                </Link>
                {student.hasSignedIn ? null : (
                  <div className="border-t border-border px-5 py-3">
                    <Button type="button" variant="subtle" onClick={() => void copyInvite(student)}>
                      copy invite link
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function InviteForm({ preview, onDone }: { preview: boolean; onDone: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [track, setTrack] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setCopied(false);
    const assigned = track || null;
    try {
      if (preview) {
        const id = `preview-${crypto.randomUUID()}`;
        const failure = previewInvite({
          id,
          email: email.trim().toLowerCase(),
          fullName: fullName.trim(),
          role: "student",
          assignedTrack: assigned,
          ...emptyProfile,
          mustChangePassword: true,
          hasSignedIn: false,
        });
        if (failure) {
          setError(failure);
          setPending(false);
          return;
        }
        setLink(inviteUrl(id));
      } else {
        const issued = await inviteStudent({
          email: email.trim().toLowerCase(),
          fullName: fullName.trim(),
          password,
          track: assigned,
        });
        setLink(inviteUrl(issued.token));
      }
      setPending(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create the account.");
      setPending(false);
    }
  }

  return (
    <form className="grid gap-4 rounded-lg border border-border bg-panel p-5 sm:grid-cols-2" onSubmit={onSubmit}>
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary sm:col-span-2">invite.sh</p>
      <p className="text-sm text-muted-foreground sm:col-span-2">
        {preview
          ? "Preview keeps this student in the browser. A real account needs the invite function deployed."
          : "No email is sent. Give them this email and password. The first sign-in asks them to choose a new password."}
      </p>
      <TextField label="Name" required value={fullName} onChange={(event) => setFullName(event.target.value)} />
      <TextField label="Email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
      <div className="sm:col-span-2">
        <TextField
          label="Password"
          type="text"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      <label className="block sm:col-span-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Starting language</span>
        <select className={`mt-1.5 ${field}`} value={track} onChange={(event) => setTrack(event.target.value)}>
          <option value="">They choose on first visit</option>
          {languages.map((entry) => (
            <option key={entry.slug} value={entry.slug}>
              {entry.title}
            </option>
          ))}
        </select>
      </label>
      {error ? (
        <div className="sm:col-span-2">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}
      {link ? (
        <div className="space-y-3 sm:col-span-2">
          <Notice tone="ok">Account created. Send them the email and password. The first sign-in asks them to change the password.</Notice>
          <input className={field} readOnly value={password} onFocus={(event) => event.currentTarget.select()} />
          <input className={field} readOnly value={link} onFocus={(event) => event.currentTarget.select()} />
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(`Email: ${email.trim()}\nPassword: ${password}`).then(() => setCopied(true));
              }}
            >
              {copied ? "copied" : "copy email and password"}
            </Button>
            <Button type="button" variant="subtle" onClick={onDone}>
              done
            </Button>
          </div>
        </div>
      ) : (
        <div className="sm:col-span-2">
          <Button type="submit" disabled={pending}>
            {pending ? "creating…" : "create account"}
          </Button>
        </div>
      )}
    </form>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-panel px-5 py-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-2 font-mono text-4xl tracking-tight text-primary">{value}</p>
    </div>
  );
}

function Presence({ signedIn }: { signedIn: boolean }) {
  return (
    <span
      className={cn("inline-block h-2.5 w-2.5 shrink-0 rounded-full", signedIn ? "bg-emerald-500" : "bg-amber-400")}
      title={signedIn ? "Signed in" : "Invited, has not signed in"}
      aria-label={signedIn ? "Signed in" : "Has not signed in"}
    />
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part.slice(0, 1).toUpperCase()).join("") || "?";
}
