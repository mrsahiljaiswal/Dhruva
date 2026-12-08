import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useCatalog } from "@/catalog/catalog-context";
import { LinkPreview } from "@/components/link-preview";
import { SiteLogo } from "@/components/site-logo";
import { Button, Notice, TextField } from "@/components/ui";
import type { CatalogItem } from "@/content/catalog";
import type { Difficulty, ResourceKind } from "@/domain";
import { inferLink } from "@/lib/sites";
import { cn } from "@/lib/cn";

const field = "mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground";

export function CatalogPage() {
  const { editable, notice, setHidden, setMeta, addLink } = useCatalog();
  const [cohortSlug, setCohortSlug] = useState(editable[0]?.slug ?? "cpp");
  const [error, setError] = useState<string | null>(null);
  const cohort = editable.find((entry) => entry.slug === cohortSlug) ?? editable[0];

  return (
    <div className="space-y-8">
      <div>
        <Link className="font-mono text-xs text-primary" to="/admin">
          ../roster
        </Link>
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.22em] text-primary">// catalog</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Links</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
          Hide a link or add one. The slug stays put, so progress students already saved still matches.
        </p>
      </div>
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <label className="block max-w-xs">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Track</span>
        <select className={field} value={cohort?.slug ?? ""} onChange={(event) => setCohortSlug(event.target.value)}>
          {editable.map((entry) => (
            <option key={entry.slug} value={entry.slug}>
              {entry.title}
            </option>
          ))}
        </select>
      </label>
      {cohort ? (
        <AddLink
          key={cohort.slug}
          cohort={cohort}
          onAdd={async (input) => {
            const failure = await addLink(input);
            setError(failure);
            return !failure;
          }}
        />
      ) : null}
      {cohort?.video ? (
        <section className="overflow-hidden rounded-lg border border-border bg-panel">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-lg font-semibold">Recommended video</h2>
          </div>
          <ul>
            <EditorRow
              item={{
                key: `${cohort.slug}/start/video/${cohort.video.slug}`,
                cohortSlug: cohort.slug,
                cohortTitle: cohort.title,
                topicSlug: "start",
                topicTitle: "Recommended video",
                kind: "video",
                slug: cohort.video.slug,
                title: cohort.video.title,
                url: cohort.video.url,
                source: cohort.video.source,
                minutes: cohort.video.minutes ?? null,
                difficulty: cohort.video.difficulty ?? null,
                hidden: cohort.video.hidden === true,
                custom: false,
              }}
              onError={setError}
              setHidden={setHidden}
              setMeta={setMeta}
            />
          </ul>
        </section>
      ) : null}
      {cohort?.topics.map((topic) => {
        const rows = [
          ...topic.videos.map((resource) => toItem(cohort, topic.slug, topic.title, "video", resource)),
          ...topic.articles.map((resource) => toItem(cohort, topic.slug, topic.title, "article", resource)),
          ...topic.questions.map((resource) => toItem(cohort, topic.slug, topic.title, "question", resource)),
        ];
        return (
          <section key={topic.slug} className="overflow-hidden rounded-lg border border-border bg-panel">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-lg font-semibold">{topic.title}</h2>
              <p className="font-mono text-[11px] text-muted-foreground">{topic.slug}</p>
            </div>
            <ul>
              {rows.map((item) => (
                <EditorRow key={item.key} item={item} onError={setError} setHidden={setHidden} setMeta={setMeta} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function toItem(
  cohort: { slug: string; title: string },
  topicSlug: string,
  topicTitle: string,
  kind: ResourceKind,
  resource: { slug: string; title: string; url: string; source: string; minutes?: number | null; difficulty?: Difficulty | null; hidden?: boolean; custom?: boolean },
): CatalogItem {
  return {
    key: `${cohort.slug}/${topicSlug}/${kind}/${resource.slug}`,
    cohortSlug: cohort.slug,
    cohortTitle: cohort.title,
    topicSlug,
    topicTitle,
    kind,
    slug: resource.slug,
    title: resource.title,
    url: resource.url,
    source: resource.source,
    minutes: resource.minutes ?? null,
    difficulty: resource.difficulty ?? null,
    hidden: resource.hidden === true,
    custom: resource.custom === true,
  };
}

function EditorRow({
  item,
  onError,
  setHidden,
  setMeta,
}: {
  item: CatalogItem;
  onError: (message: string | null) => void;
  setHidden: (item: CatalogItem, hidden: boolean) => Promise<string | null>;
  setMeta: (item: CatalogItem, meta: { minutes: number | null; difficulty: Difficulty | null }) => Promise<string | null>;
}) {
  const [minutes, setMinutes] = useState(item.minutes ? String(item.minutes) : "");
  const [difficulty, setDifficulty] = useState<Difficulty | "">(item.difficulty ?? "");

  async function save(nextMinutes: string, nextDifficulty: Difficulty | "") {
    const parsed = nextMinutes.trim() ? Number(nextMinutes) : null;
    if (parsed !== null && (!Number.isInteger(parsed) || parsed < 1 || parsed > 600)) {
      onError("Minutes should be a whole number from 1 to 600.");
      return;
    }
    const failure = await setMeta(item, { minutes: parsed, difficulty: nextDifficulty || null });
    onError(failure);
  }

  return (
    <li className={`grid gap-3 border-b border-border px-4 py-3 last:border-b-0 md:grid-cols-[1fr_7rem_8rem_auto] md:items-center ${item.hidden ? "opacity-50" : ""}`}>
      <div className="min-w-0">
        <p className="flex items-center gap-2 truncate font-semibold">
          <SiteLogo source={item.source} url={item.url} className="h-5 w-5" />
          <span className="truncate">{item.title}</span>
        </p>
        <p className="truncate font-mono text-[11px] text-muted-foreground">
          {item.kind} · {item.slug}
          {item.custom ? " · added" : ""}
          {item.hidden ? " · hidden" : ""}
        </p>
      </div>
      <input
        className="rounded-md border border-border bg-background px-2 py-1.5 font-mono text-xs"
        inputMode="numeric"
        aria-label={`Minutes for ${item.title}`}
        placeholder="min"
        value={minutes}
        onChange={(event) => setMinutes(event.target.value)}
        onBlur={() => void save(minutes, difficulty)}
      />
      <select
        className="rounded-md border border-border bg-background px-2 py-1.5 font-mono text-xs"
        aria-label={`Difficulty for ${item.title}`}
        value={difficulty}
        onChange={(event) => {
          const next = event.target.value as Difficulty | "";
          setDifficulty(next);
          void save(minutes, next);
        }}
      >
        <option value="">difficulty</option>
        <option value="easy">easy</option>
        <option value="medium">medium</option>
        <option value="hard">hard</option>
      </select>
      <Button
        variant="subtle"
        type="button"
        onClick={() =>
          void setHidden(item, !item.hidden).then((failure) => {
            onError(failure);
          })
        }
      >
        {item.hidden ? "show" : "hide"}
      </Button>
    </li>
  );
}

const kinds: Array<{ id: ResourceKind; label: string; hint: string }> = [
  { id: "video", label: "Video", hint: "A lesson, usually YouTube" },
  { id: "article", label: "Article", hint: "A page to read" },
  { id: "question", label: "Question", hint: "LeetCode, GFG, or HackerRank" },
];

function AddLink({
  cohort,
  onAdd,
}: {
  cohort: { slug: string; topics: Array<{ slug: string; title: string }> };
  onAdd: (input: {
    cohortSlug: string;
    topicSlug: string;
    kind: ResourceKind;
    title: string;
    url: string;
    source: string;
    minutes: number | null;
    difficulty: Difficulty | null;
  }) => Promise<boolean>;
}) {
  const [topicSlug, setTopicSlug] = useState(cohort.topics[0]?.slug ?? "");
  const [kind, setKind] = useState<ResourceKind>("video");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [source, setSource] = useState("");
  const [minutes, setMinutes] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function onUrl(next: string) {
    setUrl(next);
    const inferred = inferLink(next);
    if (!inferred) return;
    setSource(inferred.source);
    if (inferred.kind) setKind(inferred.kind);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    let parsed: number | null = null;
    if (kind !== "question") {
      parsed = minutes.trim() ? Number(minutes) : null;
      if (parsed !== null && (!Number.isInteger(parsed) || parsed < 1 || parsed > 600)) {
        setFormError("Minutes should be a whole number from 1 to 600.");
        return;
      }
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url.trim());
    } catch {
      setFormError("Enter a full link, including https://");
      return;
    }
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      setFormError("That link needs to start with https://");
      return;
    }
    const website = source.trim() || inferLink(url)?.source || parsedUrl.hostname.replace(/^www\./, "");
    setFormError(null);
    setPending(true);
    const ok = await onAdd({
      cohortSlug: cohort.slug,
      topicSlug,
      kind,
      title,
      url: parsedUrl.toString(),
      source: website,
      minutes: kind === "question" ? null : parsed,
      difficulty: kind === "question" ? difficulty || null : null,
    });
    setPending(false);
    if (ok) {
      setTitle("");
      setUrl("");
      setSource("");
      setMinutes("");
      setDifficulty("");
    }
  }

  const previewTitle = title.trim() || "Untitled link";
  const previewSource = source.trim() || inferLink(url)?.source || "Website";

  return (
    <form className="grid gap-4 rounded-lg border border-border bg-panel p-5 lg:grid-cols-[1fr_18rem]" onSubmit={onSubmit}>
      <div className="space-y-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">add to the course</p>
          <p className="mt-2 text-sm text-muted-foreground">Paste the link. The kind and website logo are filled in from the address. You can still change them.</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {kinds.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setKind(entry.id)}
              className={cn(
                "rounded-md border px-3 py-2 text-left",
                kind === entry.id ? "border-primary/50 bg-primary/10" : "border-border bg-background hover:border-primary/30",
              )}
            >
              <span className="block font-semibold">{entry.label}</span>
              <span className="mt-0.5 block font-mono text-[11px] text-muted-foreground">{entry.hint}</span>
            </button>
          ))}
        </div>
        <label>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Topic</span>
          <select className={field} value={topicSlug} onChange={(event) => setTopicSlug(event.target.value)}>
            {cohort.topics.map((topic) => (
              <option key={topic.slug} value={topic.slug}>
                {topic.title}
              </option>
            ))}
          </select>
        </label>
        <TextField label="Title" required value={title} onChange={(event) => setTitle(event.target.value)} />
        <TextField label="Link" type="url" required placeholder="https://" value={url} onChange={(event) => onUrl(event.target.value)} />
        <TextField label="Website" placeholder="Filled in from the link" value={source} onChange={(event) => setSource(event.target.value)} />
        {kind === "question" ? (
          <label>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Difficulty</span>
            <select className={field} value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty | "")}>
              <option value="">none</option>
              <option value="easy">easy</option>
              <option value="medium">medium</option>
              <option value="hard">hard</option>
            </select>
          </label>
        ) : (
          <TextField label="Minutes" inputMode="numeric" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        )}
        {formError ? <p className="font-mono text-xs text-red-600 dark:text-red-300">{formError}</p> : null}
        <Button type="submit" disabled={pending || !topicSlug}>
          {pending ? "saving…" : `add ${kind}`}
        </Button>
      </div>
      <div className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">card preview</p>
        {url.trim() ? (
          <LinkPreview title={previewTitle} url={url.trim()} source={previewSource} kind={kind} minutes={Number(minutes) || null} difficulty={kind === "question" ? difficulty || null : null} status="not_started" />
        ) : (
          <p className="rounded-lg border border-dashed border-border px-3 py-6 text-sm text-muted-foreground">The card shows up once a link is pasted.</p>
        )}
      </div>
    </form>
  );
}
