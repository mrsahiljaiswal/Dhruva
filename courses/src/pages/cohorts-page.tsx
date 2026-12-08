import { Link } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { useCatalog } from "@/catalog/catalog-context";
import { Meter } from "@/components/meter";
import { Frame } from "@/components/ui";
import { courses, guide, isLanguageSlug, languages, summarize, topicMinutes } from "@/content/catalog";
import type { Accent, Cohort } from "@/domain";

const stripe: Record<Accent, string> = {
  cpp: "bg-sky-400",
  java: "bg-orange-400",
  python: "bg-emerald-400",
  maths: "bg-amber-400",
};

function courseShape(cohort: Cohort) {
  let videos = cohort.video ? 1 : 0;
  let articles = 0;
  let questions = 0;
  let minutes = cohort.video?.minutes ?? 0;
  for (const topic of cohort.topics) {
    videos += topic.videos.length;
    articles += topic.articles.length;
    questions += topic.questions.length;
    minutes += topicMinutes(topic);
  }
  return { videos, articles, questions, minutes, topics: cohort.topics.length };
}

export function CohortsPage() {
  const { myProgress, person } = useAuth();
  const { library, items } = useCatalog();
  const student = person?.role === "student";
  const language = isLanguageSlug(person?.assignedTrack) ? person.assignedTrack : null;
  const overall = summarize(myProgress, items);
  const pct = overall.total === 0 ? 0 : Math.round((overall.completed / overall.total) * 100);

  return (
    <div className="space-y-10">
      <section className="grid items-stretch gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col justify-center py-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">// courses</p>
          <h1 className="caret mt-3 max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">{guide.title}</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">{guide.summary}</p>
        </div>
        <Frame tone="editor" title={student ? "progress.sh" : "catalog.sh"}>
          <div className="space-y-4 p-5 font-mono">
            <p className="text-xs text-white/40">$ dhruva status</p>
            <p className="text-5xl font-semibold tracking-tight text-emerald-300">{student ? `${pct}%` : String(courses.length).padStart(2, "0")}</p>
            <p className="text-xs text-white/55">{student ? (language ? `compiled · ${language}` : "pick a language to start") : "courses in this cohort"}</p>
            {student ? (
              <div className="pt-2">
                <Meter done={overall.completed} total={overall.total} onDark />
                <p className="mt-3 text-[11px] text-white/45">
                  wip {overall.inProgress} · todo {overall.notStarted}
                </p>
              </div>
            ) : (
              <p className="text-sm leading-6 text-white/60">Open the roster to invite someone. Share the link yourself — email is not sent.</p>
            )}
          </div>
        </Frame>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">open</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">Courses</h2>
          </div>
          <p className="font-mono text-xs text-muted-foreground">one month each</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => {
            const sample = library.find((cohort) => cohort.slug === (course.slug === "fundamentals" ? (language ?? "cpp") : course.slug));
            const trackItems =
              course.slug === "maths"
                ? items.filter((item) => item.cohortSlug === "maths")
                : language
                  ? items.filter((item) => item.cohortSlug === language)
                  : [];
            const progress = summarize(myProgress, trackItems);
            const width = progress.total === 0 ? 0 : Math.round((progress.completed / progress.total) * 100);
            const shape = sample ? courseShape(sample) : { videos: 0, articles: 0, questions: 0, minutes: 0, topics: 0 };
            const facts = [
              [String(course.weeks), "weeks"],
              [String(shape.topics), "topics"],
              [String(shape.videos), "videos"],
              [String(shape.questions), "questions"],
            ] as const;
            const href = course.slug === "fundamentals" ? "/cohorts/fundamentals" : `/cohorts/${course.slug}`;
            return (
              <Link
                key={course.slug}
                to={href}
                className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-panel transition hover:-translate-y-0.5 hover:border-primary/40"
              >
                <span className={`h-1 ${stripe[course.accent]}`} />
                <span className="flex flex-1 flex-col p-5">
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">{course.kicker}</span>
                    <span className="font-mono text-sm text-primary">{student && progress.total > 0 ? `${width}%` : "open"}</span>
                  </span>
                  <span className="mt-3 block text-2xl font-semibold tracking-tight">{course.title}</span>
                  <span className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{course.summary}</span>
                  <span className="mt-4 grid grid-cols-4 overflow-hidden rounded-md border border-border">
                    {facts.map(([value, label]) => (
                      <span key={label} className="border-r border-border px-2 py-2 text-center last:border-r-0">
                        <span className="block font-mono text-sm text-foreground">{value}</span>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{label}</span>
                      </span>
                    ))}
                  </span>
                  <span className="mt-4 block h-1.5 overflow-hidden rounded-sm bg-foreground/10">
                    <span className={`block h-full ${stripe[course.accent]}`} style={{ width: `${student ? width : 0}%` }} />
                  </span>
                  <span className="mt-2 block font-mono text-[11px] text-muted-foreground">
                    {course.slug === "fundamentals" && student && !language
                      ? "choose C++, Java, or Python"
                      : student && progress.total > 0
                        ? `${progress.completed}/${progress.total} done`
                        : "open course →"}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <Frame title="compilers.json">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Run code in the browser</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              No install for day one. Pick a compiler, then move to an editor when loops feel comfortable.
            </p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4">
          {guide.compilers.map((compiler) => (
            <a
              key={compiler.url}
              href={compiler.url}
              target="_blank"
              rel="noreferrer"
              className="border-b border-r border-border px-4 py-4 transition hover:bg-muted"
            >
              <span className="block font-mono text-[11px] text-primary">$ open</span>
              <span className="mt-1 block font-semibold">{compiler.title}</span>
              <span className="mt-1 block font-mono text-[11px] text-muted-foreground">{compiler.detail}</span>
            </a>
          ))}
        </div>
        <p className="px-5 py-4 font-mono text-xs leading-6 text-muted-foreground">// {guide.editorNote}</p>
      </Frame>

      <Frame title="notes.md">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-2xl font-semibold tracking-tight">How to use this</h2>
        </div>
        <ol>
          {guide.tips.map((tip, index) => (
            <li key={tip} className="flex gap-4 border-b border-border px-5 py-4 last:border-b-0">
              <span className="w-8 shrink-0 pt-0.5 text-right font-mono text-xs text-primary">{String(index + 1).padStart(2, "0")}</span>
              <p className="text-sm leading-6">{tip}</p>
            </li>
          ))}
        </ol>
        <p className="border-t border-border px-5 py-4 font-mono text-[11px] text-muted-foreground">
          languages: {languages.map((language) => language.title).join(" · ")}
        </p>
      </Frame>
    </div>
  );
}
