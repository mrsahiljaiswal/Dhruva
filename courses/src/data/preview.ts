import { allItems } from "@/content/catalog";
import { emptyProfile, type CatalogOverride, type Difficulty, type Person, type ProfileDraft, type ProgressRecord, type ProgressStatus, type ResourceKind } from "@/domain";

const STORAGE_KEY = "dhruva-course-preview-progress";
const LANGUAGE_KEY = "dhruva-course-preview-language";
export const PREVIEW_KEY = "dhruva-course-preview";

export function readPreviewLanguage(personId: string) {
  try {
    const parsed = JSON.parse(localStorage.getItem(LANGUAGE_KEY) ?? "{}") as Record<string, string>;
    const value = parsed[personId];
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

export function writePreviewLanguage(personId: string, track: string) {
  let parsed: Record<string, string> = {};
  try {
    const raw = JSON.parse(localStorage.getItem(LANGUAGE_KEY) ?? "{}") as Record<string, string>;
    if (raw && typeof raw === "object") parsed = raw;
  } catch {
    parsed = {};
  }
  parsed[personId] = track;
  localStorage.setItem(LANGUAGE_KEY, JSON.stringify(parsed));
}

export const demoSelf: Person = {
  id: "demo-self",
  email: "you@example.com",
  fullName: "You",
  role: "student",
  assignedTrack: null,
  ...emptyProfile,
  hasSignedIn: true,
};

export const demoAdmin: Person = {
  id: "demo-admin",
  email: "you@example.com",
  fullName: "You",
  role: "admin",
  assignedTrack: null,
  ...emptyProfile,
  hasSignedIn: true,
};

export const demoStudents: Person[] = [
  {
    id: "demo-asha",
    email: "asha@example.com",
    fullName: "Asha Rao",
    role: "student",
    assignedTrack: null,
    ...emptyProfile,
    hasSignedIn: true,
    linkedinUrl: "https://www.linkedin.com/in/asha",
    leetcodeUrl: "https://leetcode.com/u/asha",
    gfgUrl: "https://www.geeksforgeeks.org/user/asha/",
    hackerrankUrl: "https://www.hackerrank.com/asha",
    leetcodeSolved: 42,
    gfgSolved: 18,
    hackerrankSolved: 7,
  },
  {
    id: "demo-kabir",
    email: "kabir@example.com",
    fullName: "Kabir Shah",
    role: "student",
    assignedTrack: null,
    ...emptyProfile,
    hasSignedIn: false,
    mustChangePassword: true,
  },
  {
    id: "demo-meera",
    email: "meera@example.com",
    fullName: "Meera Iyer",
    role: "student",
    assignedTrack: null,
    ...emptyProfile,
    hasSignedIn: true,
    leetcodeUrl: "https://leetcode.com/u/meera",
    leetcodeSolved: 15,
  },
];

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function mark(userId: string, itemKey: string, status: ProgressStatus, days: number, id: string): ProgressRecord {
  return { id, userId, itemKey, status, updatedAt: daysAgo(days) };
}

const items = allItems();

export const demoProgress: ProgressRecord[] = [
  mark("demo-asha", items[0].key, "completed", 2, "demo-p-1"),
  mark("demo-asha", items[1].key, "completed", 2, "demo-p-2"),
  mark("demo-asha", items[2].key, "completed", 1, "demo-p-3"),
  mark("demo-asha", items[3].key, "in_progress", 0.3, "demo-p-4"),
  mark("demo-kabir", items[0].key, "in_progress", 3, "demo-p-5"),
];

function isStatus(value: unknown): value is ProgressStatus {
  return value === "not_started" || value === "in_progress" || value === "completed";
}

export function readPreviewProgress() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ProgressRecord[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((row) => row && typeof row.itemKey === "string" && isStatus(row.status));
  } catch {
    return [];
  }
}

export function writePreviewProgress(record: ProgressRecord) {
  const rows = readPreviewProgress().filter((row) => !(row.userId === record.userId && row.itemKey === record.itemKey));
  rows.push(record);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

export function previewProgress() {
  const extra = readPreviewProgress();
  const seen = new Set(extra.map((row) => `${row.userId}:${row.itemKey}`));
  return [...demoProgress.filter((row) => !seen.has(`${row.userId}:${row.itemKey}`)), ...extra];
}

const ADMIN_KEY = "dhruva-course-preview-admin";
const CATALOG_KEY = "dhruva-course-preview-catalog";
const TOPIC_NOTES_KEY = "dhruva-course-topic-notes";

type PreviewAdmin = {
  extra: Person[];
  tracks: Record<string, string | null>;
  notes: Record<string, string>;
};

function emptyAdmin(): PreviewAdmin {
  return { extra: [], tracks: {}, notes: {} };
}

function readAdmin(): PreviewAdmin {
  const raw = localStorage.getItem(ADMIN_KEY);
  if (!raw) return emptyAdmin();
  try {
    const parsed = JSON.parse(raw) as PreviewAdmin;
    return {
      extra: Array.isArray(parsed.extra) ? parsed.extra.filter((person) => person && typeof person.id === "string" && typeof person.email === "string") : [],
      tracks: parsed.tracks && typeof parsed.tracks === "object" ? parsed.tracks : {},
      notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
    };
  } catch {
    return emptyAdmin();
  }
}

function writeAdmin(state: PreviewAdmin) {
  localStorage.setItem(ADMIN_KEY, JSON.stringify(state));
}

function withProfile(person: Person, track: string | null): Person {
  return {
    ...emptyProfile,
    ...person,
    role: "student",
    assignedTrack: track,
    hasSignedIn: person.hasSignedIn === true,
    mustChangePassword: person.mustChangePassword === true,
  };
}

export function previewPeople() {
  const state = readAdmin();
  const base = demoStudents.map((person) => withProfile(person, state.tracks[person.id] ?? person.assignedTrack));
  const extra = state.extra.map((person) => withProfile(person, state.tracks[person.id] ?? person.assignedTrack ?? null));
  return [...base, ...extra];
}

const PROFILE_KEY = "dhruva-course-preview-profiles";

function readProfileStore() {
  const raw = localStorage.getItem(PROFILE_KEY);
  if (!raw) return {} as Record<string, ProfileDraft>;
  try {
    const parsed = JSON.parse(raw) as Record<string, ProfileDraft>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function readPreviewProfile(person: Person): Person {
  const stored = readProfileStore()[person.id];
  if (!stored || typeof stored.fullName !== "string") return person;
  return { ...person, ...stored };
}

export function writePreviewProfile(personId: string, draft: ProfileDraft) {
  const store = readProfileStore();
  store[personId] = draft;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(store));
}

export function previewNotes() {
  return readAdmin().notes;
}

export function previewInvite(person: Person) {
  const state = readAdmin();
  if (previewPeople().some((row) => row.email.toLowerCase() === person.email.toLowerCase())) {
    return "That email is already on the roster.";
  }
  state.extra.push(person);
  state.tracks[person.id] = person.assignedTrack;
  writeAdmin(state);
  return null;
}

export function previewAssign(userId: string, track: string | null) {
  const state = readAdmin();
  state.tracks[userId] = track;
  state.extra = state.extra.map((person) => (person.id === userId ? { ...person, assignedTrack: track } : person));
  writeAdmin(state);
}

export function previewAdminNote(userId: string, body: string) {
  const state = readAdmin();
  if (body.trim()) state.notes[userId] = body.trim();
  else delete state.notes[userId];
  writeAdmin(state);
}

function isKind(value: unknown): value is ResourceKind {
  return value === "video" || value === "article" || value === "question";
}

function isDifficulty(value: unknown): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

export function readPreviewCatalog() {
  const raw = localStorage.getItem(CATALOG_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CatalogOverride[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (row) =>
        row &&
        typeof row.itemKey === "string" &&
        typeof row.cohortSlug === "string" &&
        typeof row.topicSlug === "string" &&
        isKind(row.kind) &&
        typeof row.slug === "string" &&
        typeof row.title === "string",
    );
  } catch {
    return [];
  }
}

export function writePreviewCatalog(rows: CatalogOverride[]) {
  localStorage.setItem(CATALOG_KEY, JSON.stringify(rows));
}

function readTopicStore() {
  const raw = localStorage.getItem(TOPIC_NOTES_KEY);
  if (!raw) return {} as Record<string, Record<string, string>>;
  try {
    const parsed = JSON.parse(raw) as Record<string, Record<string, string>>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function readTopicNotes(userId: string) {
  return readTopicStore()[userId] ?? {};
}

export function writeTopicNote(userId: string, topicKey: string, body: string) {
  const store = readTopicStore();
  const mine = { ...(store[userId] ?? {}) };
  if (body.trim()) mine[topicKey] = body.trim();
  else delete mine[topicKey];
  store[userId] = mine;
  localStorage.setItem(TOPIC_NOTES_KEY, JSON.stringify(store));
}

export function asDifficulty(value: unknown): Difficulty | null {
  return isDifficulty(value) ? value : null;
}
