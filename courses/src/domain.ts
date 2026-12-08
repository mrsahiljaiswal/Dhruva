export type Role = "student" | "admin";

export type Person = {
  id: string;
  email: string;
  fullName: string | null;
  role: Role;
  assignedTrack: string | null;
  birthday: string | null;
  linkedinUrl: string | null;
  leetcodeUrl: string | null;
  gfgUrl: string | null;
  hackerrankUrl: string | null;
  avatarUrl: string | null;
  mustChangePassword: boolean;
  hasSignedIn: boolean;
  leetcodeSolved: number | null;
  gfgSolved: number | null;
  hackerrankSolved: number | null;
  statsCheckedAt: string | null;
};

export type ProfileDraft = {
  fullName: string;
  birthday: string | null;
  linkedinUrl: string | null;
  leetcodeUrl: string | null;
  gfgUrl: string | null;
  hackerrankUrl: string | null;
  avatarUrl: string | null;
};

export const emptyProfile: Omit<Person, "id" | "email" | "fullName" | "role" | "assignedTrack"> = {
  birthday: null,
  linkedinUrl: null,
  leetcodeUrl: null,
  gfgUrl: null,
  hackerrankUrl: null,
  avatarUrl: null,
  mustChangePassword: false,
  hasSignedIn: false,
  leetcodeSolved: null,
  gfgSolved: null,
  hackerrankSolved: null,
  statsCheckedAt: null,
};

export type ProgressStatus = "not_started" | "in_progress" | "completed";

export type ResourceKind = "video" | "article" | "question";

export type Difficulty = "easy" | "medium" | "hard";

export type Resource = {
  slug: string;
  title: string;
  url: string;
  source: string;
  minutes?: number | null;
  difficulty?: Difficulty | null;
  hidden?: boolean;
  custom?: boolean;
};

export type CatalogOverride = {
  itemKey: string;
  cohortSlug: string;
  topicSlug: string;
  kind: ResourceKind;
  slug: string;
  title: string;
  url: string;
  source: string;
  hidden: boolean;
  minutes: number | null;
  difficulty: Difficulty | null;
  custom: boolean;
};

export type Topic = {
  slug: string;
  title: string;
  summary: string;
  week: number;
  weekTitle: string;
  videos: Resource[];
  articles: Resource[];
  questions: Resource[];
};

export type Accent = "cpp" | "java" | "python" | "maths";

export type Cohort = {
  slug: string;
  title: string;
  summary: string;
  fit: string;
  file: string;
  accent: Accent;
  courseSlug: string;
  video: Resource | null;
  topics: Topic[];
};

export type Course = {
  slug: string;
  kicker: string;
  title: string;
  summary: string;
  fit: string;
  file: string;
  accent: Accent;
  weeks: number;
};

export type ProgressRecord = {
  id: string;
  userId: string;
  itemKey: string;
  status: ProgressStatus;
  updatedAt: string;
};
