import type { CatalogOverride, Cohort, Difficulty, ProgressStatus, Resource, ResourceKind, Topic } from "@/domain";
import { cohorts, isLanguageSlug } from "@/content/curriculum";

export { cohorts, courses, isLanguageSlug, languages } from "@/content/curriculum";

export type CatalogItem = {
  key: string;
  cohortSlug: string;
  cohortTitle: string;
  topicSlug: string;
  topicTitle: string;
  kind: ResourceKind;
  slug: string;
  title: string;
  url: string;
  source: string;
  minutes: number | null;
  difficulty: Difficulty | null;
  hidden: boolean;
  custom: boolean;
};

export const guide = {
  title: "Dhruva courses",
  summary: "Cohort 1 is four weeks of coding fundamentals. Pick one language and stay with it. Basic maths for coding sits beside it.",
  compilers: [
    {
      title: "OnlineGDB",
      detail: "C++, Java, Python",
      url: "https://www.onlinegdb.com/",
    },
    {
      title: "Programiz C++",
      detail: "Browser compiler",
      url: "https://www.programiz.com/cpp-programming/online-compiler/",
    },
    {
      title: "Programiz Java",
      detail: "Browser compiler",
      url: "https://www.programiz.com/java-programming/online-compiler/",
    },
    {
      title: "Programiz Python",
      detail: "Browser compiler",
      url: "https://www.programiz.com/python-programming/online-compiler/",
    },
  ],
  editorNote: "Once loops feel comfortable, install VS Code for C++ or Python, or IntelliJ IDEA Community Edition for Java.",
  tips: [
    "Pick one language for the month. Do not learn C++, Java, and Python at the same time.",
    "Each topic is a video, a short reading, and five problems. Do them in that order.",
    "Type every program yourself. Fixing your own syntax errors builds memory.",
    "Dry-run on paper. Trace loops and variables on a small test case before you submit.",
    "One topic a day is enough. The month is four weeks, not a weekend.",
  ],
} as const;

export function tracksFor(list: Cohort[], assignedTrack: string | null) {
  if (!isLanguageSlug(assignedTrack)) return list.filter((cohort) => cohort.courseSlug !== "fundamentals");
  return list.filter((cohort) => cohort.courseSlug !== "fundamentals" || cohort.slug === assignedTrack);
}

export function itemKey(cohortSlug: string, topicSlug: string, kind: ResourceKind, slug: string) {
  return `${cohortSlug}/${topicSlug}/${kind}/${slug}`;
}

const kinds = ["video", "article", "question"] as const;

function pushItem(
  items: CatalogItem[],
  cohort: Cohort,
  topicSlug: string,
  topicTitle: string,
  kind: ResourceKind,
  resource: Resource,
) {
  items.push({
    key: itemKey(cohort.slug, topicSlug, kind, resource.slug),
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
  });
}

export function itemsFromCohorts(list: Cohort[]) {
  const items: CatalogItem[] = [];
  for (const cohort of list) {
    if (cohort.video) pushItem(items, cohort, "start", "Recommended video", "video", cohort.video);
    for (const topic of cohort.topics) {
      for (const kind of kinds) {
        const resources = topic[kind === "video" ? "videos" : kind === "article" ? "articles" : "questions"];
        for (const resource of resources) pushItem(items, cohort, topic.slug, topic.title, kind, resource);
      }
    }
  }
  return items;
}

export function allItems() {
  return itemsFromCohorts(cohorts);
}

const fields = {
  video: "videos",
  article: "articles",
  question: "questions",
} as const;

function applyOverride(resource: Resource, override: CatalogOverride | undefined): Resource {
  if (!override || override.custom) return resource;
  return {
    ...resource,
    minutes: override.minutes,
    difficulty: override.difficulty,
    hidden: override.hidden,
  };
}

export function mergeCatalog(overrides: CatalogOverride[], includeHidden: boolean): Cohort[] {
  const next = JSON.parse(JSON.stringify(cohorts)) as Cohort[];
  const byKey = new Map(overrides.map((row) => [row.itemKey, row]));

  for (const cohort of next) {
    if (cohort.video) {
      cohort.video = applyOverride(cohort.video, byKey.get(itemKey(cohort.slug, "start", "video", cohort.video.slug)));
    }
    for (const topic of cohort.topics) {
      for (const kind of kinds) {
        const field = fields[kind];
        topic[field] = topic[field].map((resource) => applyOverride(resource, byKey.get(itemKey(cohort.slug, topic.slug, kind, resource.slug))));
        for (const override of overrides) {
          if (!override.custom || override.cohortSlug !== cohort.slug || override.topicSlug !== topic.slug || override.kind !== kind) continue;
          if (topic[field].some((resource) => resource.slug === override.slug)) continue;
          topic[field].push({
            slug: override.slug,
            title: override.title,
            url: override.url,
            source: override.source,
            minutes: override.minutes,
            difficulty: override.difficulty,
            hidden: override.hidden,
            custom: true,
          });
        }
      }
    }
    if (!includeHidden) {
      if (cohort.video?.hidden) cohort.video = null;
      for (const topic of cohort.topics) {
        topic.videos = topic.videos.filter((resource) => !resource.hidden);
        topic.articles = topic.articles.filter((resource) => !resource.hidden);
        topic.questions = topic.questions.filter((resource) => !resource.hidden);
      }
    }
  }

  return next;
}

export function topicMinutes(topic: Topic) {
  const resources = [...topic.videos, ...topic.articles, ...topic.questions].filter((resource) => !resource.hidden);
  return resources.reduce((sum, resource) => sum + (resource.minutes && resource.minutes > 0 ? resource.minutes : 0), 0);
}

export function slugify(title: string) {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return base || "link";
}

export function cohortBySlug(slug: string | undefined) {
  return cohorts.find((cohort) => cohort.slug === slug);
}

export function topicBySlug(cohort: Cohort, slug: string | undefined) {
  return cohort.topics.find((topic) => topic.slug === slug);
}

export function itemsForCohort(cohortSlug: string) {
  return allItems().filter((item) => item.cohortSlug === cohortSlug);
}

export function itemsForTopic(cohortSlug: string, topicSlug: string) {
  return allItems().filter((item) => item.cohortSlug === cohortSlug && item.topicSlug === topicSlug);
}

export function summarize(rows: Array<{ itemKey: string; status: ProgressStatus }>, items = allItems()) {
  const byKey = new Map(rows.map((row) => [row.itemKey, row.status]));
  let completed = 0;
  let inProgress = 0;
  for (const item of items) {
    const status = byKey.get(item.key) ?? "not_started";
    if (status === "completed") completed += 1;
    if (status === "in_progress") inProgress += 1;
  }
  return { completed, inProgress, notStarted: items.length - completed - inProgress, total: items.length };
}

export function statusFor(rows: Array<{ itemKey: string; status: ProgressStatus }>, key: string): ProgressStatus {
  return rows.find((row) => row.itemKey === key)?.status ?? "not_started";
}
