import { parseResourceLink, titleFromSlug, type Difficulty, type LinkPreview } from "@dhruva/shared";

const TIMEOUT_MS = 5_000;

const LEETCODE_QUERY =
  "query preview($titleSlug: String!) { question(titleSlug: $titleSlug) { questionFrontendId title difficulty topicTags { name } } }";

const LEETCODE_DIFFICULTY: Record<string, Difficulty> = {
  Easy: "BEGINNER",
  Medium: "INTERMEDIATE",
  Hard: "ADVANCED",
};

type FetchLike = typeof fetch;

async function youtube(url: string, fetchImpl: FetchLike): Promise<Pick<LinkPreview, "title" | "author">> {
  const response = await fetchImpl(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    return { title: null, author: null };
  }
  const body = (await response.json()) as { title?: unknown; author_name?: unknown };
  return {
    title: typeof body.title === "string" ? body.title : null,
    author: typeof body.author_name === "string" ? body.author_name : null,
  };
}

async function leetcode(
  slug: string,
  fetchImpl: FetchLike,
): Promise<Pick<LinkPreview, "title" | "difficulty" | "topics">> {
  const fallback = { title: titleFromSlug(slug), difficulty: null, topics: [] };
  const response = await fetchImpl("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "content-type": "application/json", referer: "https://leetcode.com/" },
    body: JSON.stringify({ query: LEETCODE_QUERY, variables: { titleSlug: slug } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    return fallback;
  }
  const body = (await response.json()) as {
    data?: {
      question?: {
        questionFrontendId?: string;
        title?: string;
        difficulty?: string;
        topicTags?: { name?: string }[];
      } | null;
    };
  };
  const question = body.data?.question;
  if (!question?.title) {
    return fallback;
  }
  return {
    title: question.questionFrontendId ? `${question.questionFrontendId}. ${question.title}` : question.title,
    difficulty: LEETCODE_DIFFICULTY[question.difficulty ?? ""] ?? null,
    topics: (question.topicTags ?? []).flatMap((tag) => (tag.name ? [tag.name] : [])).slice(0, 8),
  };
}

export async function previewLink(raw: string, fetchImpl: FetchLike = fetch): Promise<LinkPreview | null> {
  const link = parseResourceLink(raw);
  if (!link) {
    return null;
  }
  const preview: LinkPreview = { kind: link.kind, url: link.url, title: null, author: null, difficulty: null, topics: [] };
  try {
    if (link.kind === "YOUTUBE") {
      return { ...preview, ...(await youtube(link.url, fetchImpl)) };
    }
    if (link.kind === "LEETCODE") {
      return { ...preview, ...(await leetcode(link.slug, fetchImpl)) };
    }
  } catch {
    if (link.kind === "LEETCODE") {
      return { ...preview, title: titleFromSlug(link.slug) };
    }
  }
  return preview;
}
