import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { useCatalog } from "@/catalog/catalog-context";
import { LinkPreview } from "@/components/link-preview";
import { Frame, Notice } from "@/components/ui";
import { courses, isLanguageSlug, itemKey, languages, statusFor, summarize, topicMinutes } from "@/content/catalog";
import type { Accent, Cohort, ProgressStatus } from "@/domain";
import { cn } from "@/lib/cn";

const rail: Record<Accent, string> = {
  cpp: "bg-sky-400",
  java: "bg-orange-400",
  python: "bg-emerald-400",
  maths: "bg-amber-400",
};

export function CohortPage() {
  const { slug } = useParams();
  if (slug === "fundamentals") return <FundamentalsPage />;
  return <TrackPage />;
}

function FundamentalsPage() {
  const { library } = useCatalog();
  const { person, chooseLanguage } = useAuth();
  const [adminLang, setAdminLang] = useState("cpp");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const chosen = isLanguageSlug(person?.assignedTrack) ? person.assignedTrack : null;
  const active = person?.role === "admin" ? adminLang : chosen;
  const track = active ? library.find((cohort) => cohort.slug === active) : undefined;
  const course = courses.find((entry) => entry.slug === "fundamentals");

  async function pick(slug: string) {
    setError(null);
    if (person?.role !== "student") {
      setAdminLang(slug);
      return;
    }
    setPending(slug);
    const failure = await chooseLanguage(slug);
    setPending(null);
    if (failure) setError(failure);
  }

  return (
    <div className="space-y-8">
      <Frame tone="editor" title={course?.file ?? "cohort-1.md"}>
        <div className="p-6 sm:p-8">
          <Link className="font-mono text-xs text-emerald-300" to="/cohorts">
            ../courses
          </Link>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-300">{course?.kicker}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{course?.title}</h1>
          <p className="mt-3 max-w-2xl font-mono text-sm leading-6 text-white/70">// {course?.summary}</p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">{course?.fit}</p>
        </div>
      </Frame>

      <section>
        <div className="mb-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">language</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">Which language do you want to start with?</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
            The videos, articles, and problems below follow that choice. You can switch later. Progress stays on the language you already started.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {languages.map((language) => {
            const selected = active === language.slug;
            return (
              <button
                key={language.slug}
                type="button"
                disabled={pending !== null}
                onClick={() => void pick(language.slug)}
                className={cn(
                  "rounded-lg border bg-panel p-4 text-left transition hover:border-primary/40",
                  selected ? "border-primary" : "border-border",
                )}
              >
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">{language.file}</span>
                <span className="mt-2 block text-xl font-semibold tracking-tight">{language.title}</span>
                <span className="mt-2 block text-sm leading-6 text-muted-foreground">{language.blurb}</span>
                <span className="mt-3 block font-mono text-[11px] text-primary">{pending === language.slug ? "saving…" : selected ? "selected" : "start here"}</span>
              </button>
            );
          })}
        </div>
        {error ? (
          <div className="mt-4">
            <Notice tone="error">{error}</Notice>
          </div>
        ) : null}
      </section>

      {track ? <WeekOutline cohort={track} /> : null}
    </div>
  );
}

function TrackPage() {
  const { slug } = useParams();
  const { library } = useCatalog();
  const { person } = useAuth();
  const cohort = library.find((entry) => entry.slug === slug);

  if (!cohort) {
    return (
      <div className="space-y-3">
        <Link className="font-mono text-xs text-primary" to="/cohorts">
          ../courses
        </Link>
        <h1 className="text-4xl font-semibold tracking-tight">That course is not in this version</h1>
      </div>
    );
  }

  const chosen = isLanguageSlug(person?.assignedTrack) ? person.assignedTrack : null;
  if (person?.role === "student" && isLanguageSlug(slug) && !chosen) {
    return <Navigate to="/cohorts/fundamentals" replace />;
  }
  if (person?.role === "student" && isLanguageSlug(slug) && chosen && chosen !== slug) {
    return (
      <div className="space-y-3">
        <Link className="font-mono text-xs text-primary" to="/cohorts/fundamentals">
          ../fundamentals
        </Link>
        <h1 className="text-4xl font-semibold tracking-tight">You started with a different language</h1>
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">
          Open Cohort 1 and pick this language if you want to switch. Work you already marked stays on the other track.
        </p>
      </div>
    );
  }

  const course = courses.find((entry) => entry.slug === cohort.courseSlug);

  return (
    <div className="space-y-8">
      <Frame tone="editor" title={cohort.file}>
        <div className="p-6 sm:p-8">
          <Link className="font-mono text-xs text-emerald-300" to={cohort.courseSlug === "fundamentals" ? "/cohorts/fundamentals" : "/cohorts"}>
            {cohort.courseSlug === "fundamentals" ? "../fundamentals" : "../courses"}
          </Link>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-300">{course?.kicker ?? "course"}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{cohort.title}</h1>
          <p className="mt-3 max-w-2xl font-mono text-sm leading-6 text-white/70">// {cohort.summary}</p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">{cohort.fit}</p>
        </div>
      </Frame>
      <WeekOutline cohort={cohort} />
    </div>
  );
}

function WeekOutline({ cohort }: { cohort: Cohort }) {
  const { myProgress, setItemStatus } = useAuth();
  const { items } = useCatalog();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoKey = cohort.video ? itemKey(cohort.slug, "start", "video", cohort.video.slug) : "";
  const weeks = [1, 2, 3, 4];

  async function onVideoStatus(status: ProgressStatus) {
    setPending(true);
    setError(null);
    const failure = await setItemStatus(videoKey, status);
    setPending(false);
    if (failure) setError(failure);
  }

  return (
    <>
      {cohort.video ? (
        <section className="space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">00</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">Start here</h2>
            <p className="mt-1 text-sm text-muted-foreground">Watch this once, then take the topics in week order.</p>
          </div>
          <LinkPreview
            title={cohort.video.title}
            url={cohort.video.url}
            source={cohort.video.source}
            kind="video"
            minutes={cohort.video.minutes}
            difficulty={cohort.video.difficulty}
            status={statusFor(myProgress, videoKey)}
            pending={pending}
            onStatus={(status) => void onVideoStatus(status)}
          />
          {error ? <Notice tone="error">{error}</Notice> : null}
        </section>
      ) : null}

      {weeks.map((week) => {
        const topics = cohort.topics.filter((topic) => topic.week === week);
        if (topics.length === 0) return null;
        return (
          <section key={week}>
            <div className="mb-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">week {String(week).padStart(2, "0")}</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">{topics[0]?.weekTitle}</h2>
            </div>
            <ol className="overflow-hidden rounded-lg border border-border bg-panel">
              {topics.map((topic) => {
                const index = cohort.topics.findIndex((entry) => entry.slug === topic.slug);
                const topicItems = items.filter((item) => item.cohortSlug === cohort.slug && item.topicSlug === topic.slug);
                const progress = summarize(myProgress, topicItems);
                const minutes = topicMinutes(topic);
                const width = progress.total === 0 ? 0 : Math.round((progress.completed / progress.total) * 100);
                return (
                  <li key={topic.slug} className="border-b border-border last:border-b-0">
                    <Link to={`/cohorts/${cohort.slug}/topics/${topic.slug}`} className="flex items-center gap-4 px-4 py-4 transition hover:bg-muted sm:px-5">
                      <span className="w-8 shrink-0 text-right font-mono text-xs text-primary">{String(index + 1).padStart(2, "0")}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{topic.title}</span>
                        {topic.summary ? <span className="mt-1 block text-sm leading-6 text-muted-foreground">{topic.summary}</span> : null}
                        <span className="mt-1 block font-mono text-[11px] text-muted-foreground">
                          {topic.videos.length} {topic.videos.length === 1 ? "video" : "videos"} · {topic.articles.length}{" "}
                          {topic.articles.length === 1 ? "article" : "articles"} · {topic.questions.length} questions
                          {minutes > 0 ? ` · about ${minutes} min` : ""}
                        </span>
                        <span className="mt-2 block h-1 overflow-hidden rounded-sm bg-foreground/10">
                          <span className={cn("block h-full", rail[cohort.accent])} style={{ width: `${width}%` }} />
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-xs text-primary">{width}%</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </>
  );
}
