import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/auth/auth-context";
import { itemKey, itemsFromCohorts, mergeCatalog, slugify, tracksFor, type CatalogItem } from "@/content/catalog";
import { fetchCatalogOverrides, fetchMyTopicNotes, saveCatalogOverride, saveTopicNote } from "@/data/course";
import { readPreviewCatalog, readTopicNotes, writePreviewCatalog, writeTopicNote } from "@/data/preview";
import type { CatalogOverride, Cohort, Difficulty, ResourceKind } from "@/domain";

type AddLink = {
  cohortSlug: string;
  topicSlug: string;
  kind: ResourceKind;
  title: string;
  url: string;
  source: string;
  minutes: number | null;
  difficulty: Difficulty | null;
};

type CatalogValue = {
  ready: boolean;
  cohorts: Cohort[];
  library: Cohort[];
  editable: Cohort[];
  items: CatalogItem[];
  libraryItems: CatalogItem[];
  notice: string | null;
  notes: Record<string, string>;
  saveNote: (topicKey: string, body: string) => Promise<string | null>;
  setHidden: (item: CatalogItem, hidden: boolean) => Promise<string | null>;
  setMeta: (item: CatalogItem, meta: { minutes: number | null; difficulty: Difficulty | null }) => Promise<string | null>;
  addLink: (input: AddLink) => Promise<string | null>;
};

const CatalogContext = createContext<CatalogValue | null>(null);

function message(error: unknown) {
  return error instanceof Error ? error.message : "Could not save that change.";
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { person, preview } = useAuth();
  const [overrides, setOverrides] = useState<CatalogOverride[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!person) {
      setOverrides([]);
      setNotes({});
      setReady(false);
      return;
    }
    let active = true;
    setReady(false);
    const load = preview
      ? Promise.resolve({ rows: readPreviewCatalog(), notes: readTopicNotes(person.id), notice: null as string | null })
      : Promise.all([
          fetchCatalogOverrides().then(
            (rows) => ({ rows, notice: null as string | null }),
            (error: unknown) => ({ rows: [] as CatalogOverride[], notice: message(error) }),
          ),
          fetchMyTopicNotes().then(
            (rows) => rows,
            () => ({}),
          ),
        ]).then(([catalog, topicNotes]) => ({ rows: catalog.rows, notes: topicNotes, notice: catalog.notice }));

    load.then((result) => {
      if (!active) return;
      setOverrides(result.rows);
      setNotes(result.notes);
      setNotice(result.notice);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [person?.id, preview]);

  const library = useMemo(() => mergeCatalog(overrides, false), [overrides]);
  const editable = useMemo(() => mergeCatalog(overrides, true), [overrides]);
  const cohorts = useMemo(() => {
    if (person?.role === "student") return tracksFor(library, person.assignedTrack);
    return library;
  }, [library, person?.assignedTrack, person?.role]);
  const libraryItems = useMemo(() => itemsFromCohorts(library), [library]);
  const items = useMemo(() => itemsFromCohorts(cohorts), [cohorts]);

  const persist = useCallback(
    async (row: CatalogOverride) => {
      const next = [...overrides.filter((entry) => entry.itemKey !== row.itemKey), row];
      if (preview) writePreviewCatalog(next);
      else await saveCatalogOverride(row);
      setOverrides(next);
    },
    [overrides, preview],
  );

  const rowFromItem = useCallback((item: CatalogItem, patch: Partial<CatalogOverride>): CatalogOverride => {
    return {
      itemKey: item.key,
      cohortSlug: item.cohortSlug,
      topicSlug: item.topicSlug,
      kind: item.kind,
      slug: item.slug,
      title: item.title,
      url: item.url,
      source: item.source,
      hidden: item.hidden,
      minutes: item.minutes,
      difficulty: item.difficulty,
      custom: item.custom,
      ...patch,
    };
  }, []);

  const setHidden = useCallback(
    async (item: CatalogItem, hidden: boolean) => {
      try {
        await persist(rowFromItem(item, { hidden }));
        return null;
      } catch (error) {
        return message(error);
      }
    },
    [persist, rowFromItem],
  );

  const setMeta = useCallback(
    async (item: CatalogItem, meta: { minutes: number | null; difficulty: Difficulty | null }) => {
      try {
        await persist(rowFromItem(item, meta));
        return null;
      } catch (error) {
        return message(error);
      }
    },
    [persist, rowFromItem],
  );

  const addLink = useCallback(
    async (input: AddLink) => {
      const cohort = editable.find((entry) => entry.slug === input.cohortSlug);
      const topic = cohort?.topics.find((entry) => entry.slug === input.topicSlug);
      if (!cohort || !topic) return "Choose a topic that is already in the guide.";
      const field = input.kind === "video" ? topic.videos : input.kind === "article" ? topic.articles : topic.questions;
      const taken = new Set(field.map((resource) => resource.slug));
      let slug = slugify(input.title);
      let suffix = 2;
      while (taken.has(slug)) {
        slug = `${slugify(input.title).slice(0, 56)}-${suffix}`;
        suffix += 1;
      }
      const row: CatalogOverride = {
        itemKey: itemKey(input.cohortSlug, input.topicSlug, input.kind, slug),
        cohortSlug: input.cohortSlug,
        topicSlug: input.topicSlug,
        kind: input.kind,
        slug,
        title: input.title.trim(),
        url: input.url.trim(),
        source: input.source.trim() || "Link",
        hidden: false,
        minutes: input.minutes,
        difficulty: input.difficulty,
        custom: true,
      };
      try {
        await persist(row);
        return null;
      } catch (error) {
        return message(error);
      }
    },
    [editable, persist],
  );

  const saveNote = useCallback(
    async (topicKey: string, body: string) => {
      if (!person) return "Sign in again.";
      const previous = notes;
      const next = { ...notes };
      if (body.trim()) next[topicKey] = body.trim();
      else delete next[topicKey];
      setNotes(next);
      try {
        if (preview) writeTopicNote(person.id, topicKey, body);
        else await saveTopicNote(topicKey, body);
        return null;
      } catch (error) {
        setNotes(previous);
        return message(error);
      }
    },
    [notes, person, preview],
  );

  const value = useMemo<CatalogValue>(
    () => ({
      ready,
      cohorts,
      library,
      editable,
      items,
      libraryItems,
      notice,
      notes,
      saveNote,
      setHidden,
      setMeta,
      addLink,
    }),
    [ready, cohorts, library, editable, items, libraryItems, notice, notes, saveNote, setHidden, setMeta, addLink],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) throw new Error("useCatalog must be used within CatalogProvider");
  return value;
}
