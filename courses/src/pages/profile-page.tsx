import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/auth/auth-context";
import { SolvedCounts } from "@/components/solved-counts";
import { Button, Notice, TextField } from "@/components/ui";
import { uploadAvatar } from "@/data/records";
import { displayName, formatWhen } from "@/lib/format";
import { parseProfile } from "@/lib/profile";

export function ProfilePage() {
  const { person, preview, saveProfile, refreshStats } = useAuth();
  const [fullName, setFullName] = useState("");
  const [birthday, setBirthday] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [leetcodeUrl, setLeetcodeUrl] = useState("");
  const [gfgUrl, setGfgUrl] = useState("");
  const [hackerrankUrl, setHackerrankUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!person) return;
    setFullName(person.fullName ?? "");
    setBirthday(person.birthday ?? "");
    setLinkedinUrl(person.linkedinUrl ?? "");
    setLeetcodeUrl(person.leetcodeUrl ?? "");
    setGfgUrl(person.gfgUrl ?? "");
    setHackerrankUrl(person.hackerrankUrl ?? "");
    setAvatarUrl(person.avatarUrl);
  }, [person]);

  if (!person) return null;
  const name = displayName(person);

  async function onPhoto(file: File | undefined) {
    if (!file || !person) return;
    setError(null);
    setSaved(null);
    if (preview) {
      if (file.size > 700_000) {
        setError("In preview, use a photo under 700 KB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") setAvatarUrl(reader.result);
      };
      reader.readAsDataURL(file);
      return;
    }
    setPending(true);
    try {
      setAvatarUrl(await uploadAvatar(person.id, file));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not upload that photo.");
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSaved(null);
    try {
      const draft = parseProfile({ fullName, birthday, linkedinUrl, leetcodeUrl, gfgUrl, hackerrankUrl, avatarUrl });
      const failure = await saveProfile(draft);
      if (failure) {
        setError(failure);
        return;
      }
      const hasCodingLink = Boolean(draft.leetcodeUrl || draft.gfgUrl || draft.hackerrankUrl);
      const statsNote = hasCodingLink ? await refreshStats() : null;
      setSaved(statsNote ? `Profile saved. ${statsNote}` : "Profile saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your profile.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">// profile</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Your profile</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Name, birthday, photo, and the coding profiles used to count problems you have solved.
        </p>
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {saved ? <Notice tone={saved.startsWith("Profile saved.") && saved.length > "Profile saved.".length ? "info" : "ok"}>{saved}</Notice> : null}
      <form className="space-y-5 rounded-lg border border-border bg-panel p-5" onSubmit={onSubmit}>
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover ring-1 ring-border" />
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-full border border-primary/30 bg-primary/10 font-mono text-sm text-primary">
              {initials(name)}
            </span>
          )}
          <div className="space-y-2">
            <p className="font-semibold">{name}</p>
            <p className="font-mono text-xs text-muted-foreground">{person.email}</p>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center rounded-md border border-border bg-background px-3 py-1.5 font-mono text-xs hover:border-primary/40">
                choose photo
                <input
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => void onPhoto(event.target.files?.[0])}
                />
              </label>
              {avatarUrl ? (
                <Button type="button" variant="subtle" onClick={() => setAvatarUrl(null)}>
                  remove
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Name" required value={fullName} onChange={(event) => setFullName(event.target.value)} />
          <TextField label="Birthday" type="date" value={birthday} onChange={(event) => setBirthday(event.target.value)} />
        </div>
        <TextField label="LinkedIn" type="url" placeholder="https://www.linkedin.com/in/…" value={linkedinUrl} onChange={(event) => setLinkedinUrl(event.target.value)} />
        <TextField label="LeetCode" type="url" placeholder="https://leetcode.com/u/…" value={leetcodeUrl} onChange={(event) => setLeetcodeUrl(event.target.value)} />
        <TextField label="GeeksforGeeks" type="url" placeholder="https://www.geeksforgeeks.org/user/…" value={gfgUrl} onChange={(event) => setGfgUrl(event.target.value)} />
        <TextField label="HackerRank" type="url" placeholder="https://www.hackerrank.com/…" value={hackerrankUrl} onChange={(event) => setHackerrankUrl(event.target.value)} />
        <SolvedCounts
          person={{
            ...person,
            leetcodeUrl: leetcodeUrl.trim() || null,
            gfgUrl: gfgUrl.trim() || null,
            hackerrankUrl: hackerrankUrl.trim() || null,
          }}
        />
        {person.statsCheckedAt ? (
          <p className="font-mono text-[11px] text-muted-foreground">Counts checked {formatWhen(person.statsCheckedAt)}.</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "saving…" : "save profile"}
          </Button>
          <Button
            type="button"
            variant="subtle"
            disabled={pending || (!leetcodeUrl.trim() && !gfgUrl.trim() && !hackerrankUrl.trim())}
            onClick={() => {
              setPending(true);
              setError(null);
              void refreshStats().then((note) => {
                setPending(false);
                if (note) setError(note);
                else setSaved("Solved counts updated.");
              });
            }}
          >
            refresh counts
          </Button>
        </div>
      </form>
    </div>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part.slice(0, 1).toUpperCase()).join("") || "?";
}
