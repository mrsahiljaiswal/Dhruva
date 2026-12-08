import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { useCatalog } from "@/catalog/catalog-context";
import { LinkPreview } from "@/components/link-preview";
import { Button, Frame, Notice, TextArea } from "@/components/ui";
import { itemKey, statusFor, topicMinutes } from "@/content/catalog";
import type { ProgressStatus, Resource, ResourceKind } from "@/domain";

const sections: Array<{ kind: ResourceKind; title: string; hint: string; field: "videos" | "articles" | "questions" }> = [
  { kind: "video", title: "Watch", hint: "Play a lesson here, or open it on YouTube.", field: "videos" },
  { kind: "article", title: "Read", hint: "Articles, with the site logo beside each one.", field: "articles" },
  { kind: "question", title: "Solve", hint: "Practice problems. The logo is the site the question lives on.", field: "questions" },
];

export function TopicPage() {
  const { slug, topicSlug } = useParams();
  const { cohorts, library } = useCatalog();
  const cohort = cohorts.find((entry) => entry.slug === slug);
  const topic = cohort?.topics.find((entry) => entry.slug === topicSlug);
  const { myProgress, setItemStatus, person } = useAuth();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!cohort || !topic) {
    const assignedElsewhere = person?.role === "student" && person.assignedTrack && library.some((entry) => entry.slug === slug);
    return (
      <div className="space-y-3">
        <Link className="font-mono text-xs text-primary" to="/cohorts">
          ../cohorts
        </Link>
        <h1 className="text-4xl font-semibold tracking-tight">
          {assignedElsewhere ? "That language is not assigned to you" : "That topic is not in this version"}
        </h1>
      </div>
    );
  }

  const index = cohort.topics.findIndex((entry) => entry.slug === topic.slug);
  const minutes = topicMinutes(topic);
  const noteKey = `${cohort.slug}/${topic.slug}`;

  async function onStatus(key: string, status: ProgressStatus) {
    setPendingKey(key);
    setError(null);
    const failure = await setItemStatus(key, status);
    setPendingKey(null);
    if (failure) setError(failure);
  }

  return (
    <div className="space-y-8">
      <Frame title={`${cohort.file} · topic`}>
        <div className="p-5 sm:p-6">
          <Link className="font-mono text-xs text-primary" to={`/cohorts/${cohort.slug}`}>
            {`../${cohort.file}`}
          </Link>
          <p className="mt-4 font-mono text-xs text-muted-foreground">
            {topic.weekTitle} · {String(index + 1).padStart(2, "0")} / {String(cohort.topics.length).padStart(2, "0")}
            {minutes > 0 ? ` · about ${minutes} min` : ""}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{topic.title}</h1>
          {topic.summary ? <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{topic.summary}</p> : null}
          <TopicNote topicKey={noteKey} />
        </div>
      </Frame>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {sections.map((section) => {
        const resources = topic[section.field] as Resource[];
        if (resources.length === 0) return null;
        return (
          <section key={section.kind} className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">// {section.kind}</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">{section.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{section.hint}</p>
              </div>
              <p className="font-mono text-xs text-muted-foreground">{String(resources.length).padStart(2, "0")}</p>
            </div>
            <div className="space-y-3">
              {resources.map((resource) => {
                const key = itemKey(cohort.slug, topic.slug, section.kind, resource.slug);
                return (
                  <LinkPreview
                    key={key}
                    title={resource.title}
                    url={resource.url}
                    source={resource.source}
                    kind={section.kind}
                    minutes={resource.minutes}
                    difficulty={resource.difficulty}
                    status={statusFor(myProgress, key)}
                    pending={pendingKey === key}
                    onStatus={(status) => void onStatus(key, status)}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function TopicNote({ topicKey }: { topicKey: string }) {
  const { notes, saveNote } = useCatalog();
  const stored = notes[topicKey] ?? "";
  const [draft, setDraft] = useState(stored);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setDraft(stored);
  }, [stored]);

  return (
    <form
      className="mt-5 max-w-xl space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        void saveNote(topicKey, draft).then((failure) => {
          setPending(false);
          setFailed(Boolean(failure));
          setMessage(failure ?? "Note saved. Only you can see it.");
        });
      }}
    >
      <TextArea label="Your note" rows={3} maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="subtle" disabled={pending}>
          {pending ? "saving…" : "save note"}
        </Button>
        {message ? <span className={`font-mono text-[11px] ${failed ? "text-red-600 dark:text-red-300" : "text-muted-foreground"}`}>{message}</span> : null}
      </div>
    </form>
  );
}
