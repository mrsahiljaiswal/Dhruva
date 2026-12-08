import type { CatalogOverride, ResourceKind } from "@/domain";
import { asDifficulty } from "@/data/preview";
import { SCHEMA_HINT } from "@/data/records";
import { requireClient } from "@/lib/supabase";

function isKind(value: string): value is ResourceKind {
  return value === "video" || value === "article" || value === "question";
}

type CatalogRow = {
  item_key: string;
  cohort_slug: string;
  topic_slug: string;
  kind: string;
  slug: string;
  title: string;
  url: string;
  source: string;
  hidden: boolean;
  minutes: number | null;
  difficulty: string | null;
  custom: boolean;
};

function mapOverride(row: CatalogRow): CatalogOverride | null {
  if (!isKind(row.kind)) return null;
  return {
    itemKey: row.item_key,
    cohortSlug: row.cohort_slug,
    topicSlug: row.topic_slug,
    kind: row.kind,
    slug: row.slug,
    title: row.title,
    url: row.url,
    source: row.source,
    hidden: row.hidden,
    minutes: row.minutes && row.minutes > 0 ? row.minutes : null,
    difficulty: asDifficulty(row.difficulty),
    custom: row.custom,
  };
}

export async function fetchCatalogOverrides() {
  const { data, error } = await requireClient().from("catalog_items").select("item_key, cohort_slug, topic_slug, kind, slug, title, url, source, hidden, minutes, difficulty, custom");
  if (error) throw new Error(/catalog_items|schema cache/i.test(error.message) ? SCHEMA_HINT : error.message);
  return ((data ?? []) as CatalogRow[]).map(mapOverride).filter((row): row is CatalogOverride => row !== null);
}

export async function saveCatalogOverride(row: CatalogOverride) {
  const { error } = await requireClient().from("catalog_items").upsert({
    item_key: row.itemKey,
    cohort_slug: row.cohortSlug,
    topic_slug: row.topicSlug,
    kind: row.kind,
    slug: row.slug,
    title: row.title,
    url: row.url,
    source: row.source,
    hidden: row.hidden,
    minutes: row.minutes,
    difficulty: row.difficulty,
    custom: row.custom,
  });
  if (error) throw new Error(/catalog_items|schema cache/i.test(error.message) ? SCHEMA_HINT : error.message);
}

export async function fetchMyTopicNotes() {
  const { data, error } = await requireClient().from("topic_notes").select("topic_key, body");
  if (error) {
    if (/topic_notes|schema cache/i.test(error.message)) return {};
    throw new Error(error.message);
  }
  const notes: Record<string, string> = {};
  for (const row of (data ?? []) as Array<{ topic_key: string; body: string }>) notes[row.topic_key] = row.body;
  return notes;
}

export async function saveTopicNote(topicKey: string, body: string) {
  const client = requireClient();
  const { data, error: userError } = await client.auth.getUser();
  if (userError || !data.user) throw new Error(userError?.message ?? "Sign in again.");
  const trimmed = body.trim();
  if (!trimmed) {
    const { error } = await client.from("topic_notes").delete().eq("user_id", data.user.id).eq("topic_key", topicKey);
    if (error) throw new Error(error.message);
    return;
  }
  const { error } = await client.from("topic_notes").upsert(
    { user_id: data.user.id, topic_key: topicKey, body: trimmed },
    { onConflict: "user_id,topic_key" },
  );
  if (error) throw new Error(/topic_notes|schema cache/i.test(error.message) ? SCHEMA_HINT : error.message);
}

export async function assignTrack(userId: string, track: string | null) {
  const { error } = await requireClient().rpc("assign_track", { student_id: userId, track });
  if (error) throw new Error(/assign_track|schema cache/i.test(error.message) ? SCHEMA_HINT : error.message);
}

export async function chooseLanguage(track: string) {
  const { error } = await requireClient().rpc("choose_language", { track });
  if (error) throw new Error(/choose_language|schema cache/i.test(error.message) ? SCHEMA_HINT : error.message);
}

export async function saveAdminNote(userId: string, body: string) {
  const client = requireClient();
  const trimmed = body.trim();
  if (!trimmed) {
    const { error } = await client.from("student_notes").delete().eq("user_id", userId);
    if (error) throw new Error(/student_notes|schema cache/i.test(error.message) ? SCHEMA_HINT : error.message);
    return;
  }
  const { error } = await client.from("student_notes").upsert({ user_id: userId, body: trimmed });
  if (error) throw new Error(/student_notes|schema cache/i.test(error.message) ? SCHEMA_HINT : error.message);
}

export type IssuedInvite = { id: string; email: string; token: string };

function readInvite(data: unknown): IssuedInvite {
  if (!data || typeof data !== "object") throw new Error("Could not create the invite link.");
  if ("error" in data && typeof data.error === "string") throw new Error(data.error);
  if (!("token" in data) || typeof data.token !== "string" || !("email" in data) || typeof data.email !== "string") {
    throw new Error("Could not create the invite link.");
  }
  const id = "id" in data && typeof data.id === "string" ? data.id : "";
  return { id, email: data.email, token: data.token };
}

export function inviteUrl(token: string) {
  return `${window.location.origin}/join/${token}`;
}

export async function inviteStudent(input: { email: string; fullName: string; password: string; track: string | null }) {
  const { data, error } = await requireClient().functions.invoke("invite-student", { body: { mode: "create", ...input } });
  if (error) throw new Error(await explainInviteError(error));
  return readInvite(data);
}

export async function refreshInviteLink(userId: string) {
  const { data, error } = await requireClient().functions.invoke("invite-student", { body: { mode: "link", userId } });
  if (error) throw new Error(await explainInviteError(error));
  return readInvite(data);
}

export async function acceptInvite(token: string, password: string) {
  const { data, error } = await requireClient().functions.invoke("accept-invite", { body: { token, password } });
  if (error) {
    const parsed = await readFunctionError(error);
    if (/failed to send a request|not found|404|FunctionsRelayError|FunctionsFetchError/i.test(parsed)) {
      throw new Error("Deploy accept-invite, then open the link again. From the courses folder: supabase functions deploy accept-invite");
    }
    throw new Error(parsed);
  }
  if (!data || typeof data !== "object" || !("email" in data) || typeof data.email !== "string") {
    if (data && typeof data === "object" && "error" in data && typeof data.error === "string") throw new Error(data.error);
    throw new Error("Could not accept that invite.");
  }
  return data.email;
}

async function explainInviteError(error: unknown) {
  const parsed = await readFunctionError(error);
  if (/failed to send a request|not found|404|FunctionsRelayError|FunctionsFetchError/i.test(parsed)) {
    return "Deploy invite-student, then try again. From the courses folder: supabase functions deploy invite-student";
  }
  return parsed;
}

export async function refreshCodingStats(userId?: string) {
  const { data, error } = await requireClient().functions.invoke("coding-stats", { body: userId ? { userId } : {} });
  if (error) {
    const parsed = await readFunctionError(error);
    if (/failed to send a request|not found|404|FunctionsRelayError|FunctionsFetchError/i.test(parsed)) {
      throw new Error("Deploy coding-stats, then try again. From the courses folder: supabase functions deploy coding-stats");
    }
    throw new Error(parsed);
  }
  if (data && typeof data === "object" && "error" in data && typeof data.error === "string") throw new Error(data.error);
  const notes =
    data && typeof data === "object" && "notes" in data && Array.isArray(data.notes)
      ? data.notes.filter((note: unknown): note is string => typeof note === "string")
      : [];
  return notes as string[];
}

async function readFunctionError(error: unknown) {
  const fallback = error instanceof Error ? error.message : "Could not create the account.";
  const context = error && typeof error === "object" && "context" in error ? (error as { context?: { json?: () => Promise<unknown> } }).context : undefined;
  if (!context?.json) return fallback;
  try {
    const body = await context.json();
    if (body && typeof body === "object" && "error" in body && typeof body.error === "string") return body.error;
  } catch {
    return fallback;
  }
  return fallback;
}
