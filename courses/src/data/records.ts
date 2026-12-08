import type { Person, ProfileDraft, ProgressRecord, ProgressStatus } from "@/domain";
import { requireClient } from "@/lib/supabase";

export const SCHEMA_HINT = "Run the latest courses/supabase/schema.sql in the Supabase SQL editor, then refresh.";

const PROFILE_COLUMNS =
  "id, email, full_name, role, assigned_track, birthday, linkedin_url, leetcode_url, gfg_url, hackerrank_url, avatar_url, must_change_password, has_signed_in, leetcode_solved, gfg_solved, hackerrank_solved, stats_checked_at";

type ProfileRow = {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  assigned_track?: string | null;
  birthday?: string | null;
  linkedin_url?: string | null;
  leetcode_url?: string | null;
  gfg_url?: string | null;
  hackerrank_url?: string | null;
  avatar_url?: string | null;
  must_change_password?: boolean | null;
  has_signed_in?: boolean | null;
  leetcode_solved?: number | null;
  gfg_solved?: number | null;
  hackerrank_solved?: number | null;
  stats_checked_at?: string | null;
};

type ProgressRow = {
  id: string;
  user_id: string;
  item_key: string;
  status: string;
  updated_at: string;
};

function countOf(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function mapPerson(row: ProfileRow): Person {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role === "admin" ? "admin" : "student",
    assignedTrack: row.assigned_track ?? null,
    birthday: row.birthday ?? null,
    linkedinUrl: row.linkedin_url ?? null,
    leetcodeUrl: row.leetcode_url ?? null,
    gfgUrl: row.gfg_url ?? null,
    hackerrankUrl: row.hackerrank_url ?? null,
    avatarUrl: row.avatar_url ?? null,
    mustChangePassword: row.must_change_password === true,
    hasSignedIn: row.has_signed_in === true,
    leetcodeSolved: countOf(row.leetcode_solved),
    gfgSolved: countOf(row.gfg_solved),
    hackerrankSolved: countOf(row.hackerrank_solved),
    statsCheckedAt: row.stats_checked_at ?? null,
  };
}

function missingColumn(message: string) {
  return /schema cache|column|birthday|linkedin_url|leetcode_url|gfg_url|hackerrank_url|avatar_url|must_change_password|has_signed_in|leetcode_solved|gfg_solved|hackerrank_solved|stats_checked_at|assigned_track/i.test(
    message,
  );
}

function asStatus(value: string): ProgressStatus {
  if (value === "in_progress" || value === "completed" || value === "not_started") return value;
  return "not_started";
}

function mapProgress(row: ProgressRow): ProgressRecord {
  return {
    id: row.id,
    userId: row.user_id,
    itemKey: row.item_key,
    status: asStatus(row.status),
    updatedAt: row.updated_at,
  };
}

export async function fetchProfile(userId: string) {
  const client = requireClient();
  let result = await client.from("profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle();
  if (result.error && missingColumn(result.error.message)) {
    result = await client.from("profiles").select("id, email, full_name, role, assigned_track").eq("id", userId).maybeSingle();
  }
  if (result.error && missingColumn(result.error.message)) {
    result = await client.from("profiles").select("id, email, full_name, role").eq("id", userId).maybeSingle();
  }
  if (result.error) throw new Error(result.error.message);
  return result.data ? mapPerson(result.data as ProfileRow) : null;
}

export async function updateMyProfile(input: ProfileDraft) {
  const client = requireClient();
  const { data, error: userError } = await client.auth.getUser();
  if (userError || !data.user) throw new Error(userError?.message ?? "Sign in again.");
  const { error } = await client
    .from("profiles")
    .update({
      full_name: input.fullName,
      birthday: input.birthday,
      linkedin_url: input.linkedinUrl,
      leetcode_url: input.leetcodeUrl,
      gfg_url: input.gfgUrl,
      hackerrank_url: input.hackerrankUrl,
      avatar_url: input.avatarUrl,
    })
    .eq("id", data.user.id);
  if (error) throw new Error(missingColumn(error.message) ? SCHEMA_HINT : error.message);
}

export async function uploadAvatar(userId: string, file: File) {
  if (file.size > 2 * 1024 * 1024) throw new Error("Use a photo under 2 MB.");
  const type = file.type === "image/png" ? "image/png" : file.type === "image/webp" ? "image/webp" : file.type === "image/jpeg" ? "image/jpeg" : null;
  if (!type) throw new Error("Use a JPG, PNG, or WebP photo.");
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const client = requireClient();
  const { error } = await client.storage.from("avatars").upload(`${userId}/avatar.${ext}`, file, {
    upsert: true,
    contentType: type,
    cacheControl: "3600",
  });
  if (error) {
    throw new Error(/bucket|not found|avatars/i.test(error.message) ? "Run the latest schema.sql so profile photos can be stored, then try again." : error.message);
  }
  const { data } = client.storage.from("avatars").getPublicUrl(`${userId}/avatar.${ext}`);
  return `${data.publicUrl}?v=${Date.now()}`;
}

export async function markSignedIn() {
  const { error } = await requireClient().rpc("mark_signed_in");
  if (error && !/mark_signed_in|schema cache/i.test(error.message)) throw new Error(error.message);
}

export async function clearPasswordPrompt() {
  const { error } = await requireClient().rpc("clear_password_prompt");
  if (error) throw new Error(/clear_password_prompt|schema cache/i.test(error.message) ? SCHEMA_HINT : error.message);
}

export async function fetchMyProgress(userId: string) {
  const { data, error } = await requireClient()
    .from("progress")
    .select("id, user_id, item_key, status, updated_at")
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return ((data ?? []) as ProgressRow[]).map(mapProgress);
}

export async function fetchRoster() {
  const client = requireClient();
  let schemaNote: string | null = null;
  const full = await client.from("profiles").select(PROFILE_COLUMNS).order("full_name");
  let peopleRows: ProfileRow[] = [];
  if (!full.error) {
    peopleRows = (full.data ?? []) as ProfileRow[];
  } else if (missingColumn(full.error.message)) {
    schemaNote = SCHEMA_HINT;
    const withTrack = await client.from("profiles").select("id, email, full_name, role, assigned_track").order("full_name");
    if (!withTrack.error) {
      peopleRows = (withTrack.data ?? []) as ProfileRow[];
    } else if (missingColumn(withTrack.error.message)) {
      const basic = await client.from("profiles").select("id, email, full_name, role").order("full_name");
      if (basic.error) throw new Error(basic.error.message);
      peopleRows = (basic.data ?? []) as ProfileRow[];
    } else {
      throw new Error(withTrack.error.message);
    }
  } else {
    throw new Error(full.error.message);
  }
  const progressResult = await client.from("progress").select("id, user_id, item_key, status, updated_at");
  if (progressResult.error) throw new Error(progressResult.error.message);

  const notes: Record<string, string> = {};
  const notesResult = await client.from("student_notes").select("user_id, body");
  if (notesResult.error) {
    if (!schemaNote && /student_notes|schema cache/i.test(notesResult.error.message)) {
      schemaNote = "Run the latest courses/supabase/schema.sql in the Supabase SQL editor, then refresh.";
    }
  } else {
    for (const row of (notesResult.data ?? []) as Array<{ user_id: string; body: string }>) notes[row.user_id] = row.body;
  }

  return {
    people: peopleRows.map(mapPerson).filter((person) => person.role === "student"),
    progress: ((progressResult.data ?? []) as ProgressRow[]).map(mapProgress),
    notes,
    schemaNote,
  };
}

export async function upsertProgress(userId: string, input: { itemKey: string; status: ProgressStatus }) {
  const { error } = await requireClient().from("progress").upsert(
    {
      user_id: userId,
      item_key: input.itemKey,
      status: input.status,
    },
    { onConflict: "user_id,item_key" },
  );
  if (error) throw new Error(error.message);
}
