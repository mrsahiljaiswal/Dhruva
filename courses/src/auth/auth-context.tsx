import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { chooseLanguage as chooseLanguageRequest, refreshCodingStats } from "@/data/course";
import {
  PREVIEW_KEY,
  demoAdmin,
  demoSelf,
  previewNotes,
  previewPeople,
  previewProgress,
  readPreviewLanguage,
  readPreviewProfile,
  readPreviewProgress,
  writePreviewLanguage,
  writePreviewProfile,
  writePreviewProgress,
} from "@/data/preview";
import { clearPasswordPrompt, fetchMyProgress, fetchProfile, fetchRoster, markSignedIn, updateMyProfile, upsertProgress } from "@/data/records";
import type { Person, ProfileDraft, ProgressRecord, ProgressStatus } from "@/domain";
import { requireClient, supabase, supabaseConfigured } from "@/lib/supabase";

type PreviewRole = "student" | "admin";

type AuthContextValue = {
  ready: boolean;
  configured: boolean;
  preview: boolean;
  recovery: boolean;
  person: Person | null;
  signedIn: boolean;
  authError: string | null;
  myProgress: ProgressRecord[];
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  enterPreview: (role: PreviewRole) => void;
  setItemStatus: (itemKey: string, status: ProgressStatus) => Promise<string | null>;
  loadRoster: () => Promise<{ people: Person[]; progress: ProgressRecord[]; notes: Record<string, string>; schemaNote: string | null }>;
  saveProfile: (draft: ProfileDraft) => Promise<string | null>;
  refreshStats: (userId?: string) => Promise<string | null>;
  chooseLanguage: (track: string) => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function message(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [previewRole, setPreviewRole] = useState<PreviewRole | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [account, setAccount] = useState<Person | null>(null);
  const [previewPerson, setPreviewPerson] = useState<Person | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [myProgress, setMyProgress] = useState<ProgressRecord[]>([]);

  useEffect(() => {
    if (supabaseConfigured) return;
    const saved = sessionStorage.getItem(PREVIEW_KEY);
    if (saved === "student" || saved === "admin") setPreviewRole(saved);
    setReady(true);
  }, []);

  useEffect(() => {
    if (previewRole === "student") {
      const base = readPreviewProfile(demoSelf);
      const language = readPreviewLanguage(demoSelf.id);
      setPreviewPerson(language ? { ...base, assignedTrack: language } : base);
    }
    else if (previewRole === "admin") setPreviewPerson(readPreviewProfile(demoAdmin));
    else setPreviewPerson(null);
  }, [previewRole]);

  useEffect(() => {
    if (!supabaseConfigured || !supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (!data.session) setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(next);
      if (!next) {
        setAccount(null);
        setReady(true);
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const userId = session?.user.id;
    if (!userId) return;
    let active = true;
    setReady(false);
    fetchProfile(userId)
      .then((profile) => {
        if (!active) return;
        setAccount(profile);
        setAuthError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAccount(null);
        setAuthError(message(error));
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [session?.user.id]);

  const person = previewRole ? (previewPerson ?? (previewRole === "admin" ? demoAdmin : demoSelf)) : account;

  useEffect(() => {
    if (!account || account.hasSignedIn || previewRole) return;
    let active = true;
    markSignedIn()
      .then(() => {
        if (active) setAccount((current) => (current && current.id === account.id ? { ...current, hasSignedIn: true } : current));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [account?.id, account?.hasSignedIn, previewRole]);

  useEffect(() => {
    if (!person) {
      setMyProgress([]);
      return;
    }
    let active = true;
    const load = previewRole
      ? Promise.resolve(readPreviewProgress().filter((row) => row.userId === person.id))
      : fetchMyProgress(person.id);
    load
      .then((rows) => {
        if (active) setMyProgress(rows);
      })
      .catch((error: unknown) => {
        if (active) setAuthError(message(error));
      });
    return () => {
      active = false;
    };
  }, [person?.id, previewRole]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await requireClient().auth.signInWithPassword({ email: email.trim(), password });
    return error ? error.message : null;
  }, []);

  const signOut = useCallback(async () => {
    sessionStorage.removeItem(PREVIEW_KEY);
    setPreviewRole(null);
    setAccount(null);
    if (supabaseConfigured && supabase) await supabase.auth.signOut();
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const { error } = await requireClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return error ? error.message : null;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await requireClient().auth.updateUser({ password });
    if (error) return error.message;
    if (person?.mustChangePassword) {
      try {
        await clearPasswordPrompt();
      } catch (reason) {
        return message(reason);
      }
    }
    setRecovery(false);
    setAccount((current) => (current ? { ...current, mustChangePassword: false } : current));
    return null;
  }, [person?.mustChangePassword]);

  const enterPreview = useCallback((role: PreviewRole) => {
    sessionStorage.setItem(PREVIEW_KEY, role);
    setPreviewRole(role);
  }, []);

  const setItemStatus = useCallback(
    async (itemKey: string, status: ProgressStatus) => {
      if (!person) return "Sign in again before updating progress.";
      const previous = myProgress;
      const existing = previous.find((row) => row.itemKey === itemKey);
      const nextRow: ProgressRecord = {
        id: existing?.id ?? crypto.randomUUID(),
        userId: person.id,
        itemKey,
        status,
        updatedAt: new Date().toISOString(),
      };
      setMyProgress([...previous.filter((row) => row.itemKey !== itemKey), nextRow]);
      try {
        if (previewRole) {
          writePreviewProgress(nextRow);
          return null;
        }
        await upsertProgress(person.id, { itemKey, status });
        return null;
      } catch (error) {
        setMyProgress(previous);
        return message(error);
      }
    },
    [myProgress, person, previewRole],
  );

  const loadRoster = useCallback(async () => {
    if (previewRole) return { people: previewPeople(), progress: previewProgress(), notes: previewNotes(), schemaNote: null };
    return fetchRoster();
  }, [previewRole]);

  const saveProfile = useCallback(
    async (draft: ProfileDraft) => {
      if (!person) return "Sign in again.";
      try {
        if (previewRole) {
          writePreviewProfile(person.id, draft);
          const next = { ...person, ...draft };
          setPreviewPerson(next);
          return null;
        }
        await updateMyProfile(draft);
        setAccount((current) => (current ? { ...current, ...draft } : current));
        return null;
      } catch (error) {
        return message(error);
      }
    },
    [person, previewRole],
  );

  const chooseLanguage = useCallback(
    async (track: string) => {
      if (!person || person.role !== "student") return "Only a student chooses a starting language.";
      try {
        if (previewRole) {
          writePreviewLanguage(person.id, track);
          setPreviewPerson((current) => (current ? { ...current, assignedTrack: track } : current));
          return null;
        }
        await chooseLanguageRequest(track);
        setAccount((current) => (current ? { ...current, assignedTrack: track } : current));
        return null;
      } catch (error) {
        return message(error);
      }
    },
    [person, previewRole],
  );

  const refreshStats = useCallback(
    async (userId?: string) => {
      if (!person) return "Sign in again.";
      if (previewRole) return "Solved counts load once Supabase is connected.";
      try {
        const notes = await refreshCodingStats(userId);
        if (!userId || userId === person.id) {
          const fresh = await fetchProfile(person.id);
          if (fresh) setAccount(fresh);
        }
        return notes.length ? notes.join(" ") : null;
      } catch (error) {
        return message(error);
      }
    },
    [person, previewRole],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      configured: supabaseConfigured,
      preview: previewRole !== null,
      recovery,
      person,
      signedIn: session !== null,
      authError,
      myProgress,
      signIn,
      signOut,
      requestPasswordReset,
      updatePassword,
      enterPreview,
      setItemStatus,
      loadRoster,
      saveProfile,
      refreshStats,
      chooseLanguage,
    }),
    [
      ready,
      previewRole,
      recovery,
      person,
      session,
      authError,
      myProgress,
      signIn,
      signOut,
      requestPasswordReset,
      updatePassword,
      enterPreview,
      setItemStatus,
      loadRoster,
      saveProfile,
      refreshStats,
      chooseLanguage,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
