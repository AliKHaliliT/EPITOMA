// Persistence + sync for resume/CV documents.
//
// Documents live in localStorage under `os_resumes`. They are built from an
// imported portfolio snapshot (see portfolio/source.ts) via resumeDefaults.
// "Sync" refreshes the synced content from the snapshot while preserving
// structure (custom sections, order, headings, per-entry hidden/order) and
// style. A null snapshot builds/keeps a blank document.

import { safeSetItem } from "@/shared/lib";
import { PortfolioSettings, PortfolioSnapshot } from "@/shared/contract";
import {
  DocumentKind,
  PersonalDetails,
  ResumeDocument,
  ResumeEntry,
  ResumeSection,
} from "./model";
import {
  DEFAULT_STYLE,
  buildEntries,
  buildSections,
} from "./defaults";

const STORAGE_KEY = "os_resumes";

/** A saved store the builder could not read, kept aside instead of rendered. */
export interface RefusedCopy {
  /** The localStorage key holding the copy, which is what the owner copies out or clears. */
  key: string;
  /** Why the copy could not be read, in the words of the parser that refused it. */
  reason: string;
}

// What the latest read of the store could not use. A read that succeeds, or finds
// nothing saved, leaves the list, so the builder only ever names a live problem.
const refusals = new Map<string, RefusedCopy>();

// The description editor used to write every space of a text as a non-breaking
// one, and no line can break at those. Such a text holds no ordinary space
// between its words, so it is told by that and given its spaces back, while a
// non-breaking space its author put among ordinary ones stays.
const withSpaces = (html: string): string =>
  / /.test(html.replace(/<[^>]*>/g, "")) ? html : html.replaceAll("&nbsp;", " ");

// Mends each description while a kept document is parsed, whatever the shape around it.
const mend = (key: string, value: unknown): unknown =>
  key === "description" && typeof value === "string" ? withSpaces(value) : value;

let idSeq = 0;
const newId = (now: number) => `doc-${now}-${idSeq++}`;

/** Build the header (personal details) from the snapshot's settings. */
function buildPersonal(settings: PortfolioSettings): PersonalDetails {
  const links: PersonalDetails["links"] = [];
  const push = (label: string, url: string | undefined, icon: string) => {
    if (url) links.push({ label, url, icon });
  };
  push("Website", settings.website, "Globe");
  push("GitHub", settings.github, "Github");
  push("LinkedIn", settings.linkedin, "Linkedin");
  push("Twitter", settings.twitter, "Twitter");
  push("Scholar", settings.scholar, "GraduationCap");
  push("Medium", settings.medium, "BookOpen");
  push("ORCID", settings.orcid, "Link2");

  const extra: Record<string, string> = {};
  if (settings.nationality) extra.Nationality = settings.nationality;
  if (settings.dateOfBirth) extra["Date of Birth"] = settings.dateOfBirth;
  if (settings.availability) extra.Availability = settings.availability;
  if (settings.workMode) extra["Work Mode"] = settings.workMode;

  return {
    name: settings.name,
    title: settings.role,
    location: settings.location,
    email: settings.email,
    phone: settings.phone,
    photo: settings.avatar,
    links,
    extra,
  };
}

/** Merge freshly-built website entries into an existing synced section,
 *  preserving per-entry `hidden` flag and relative order via `sourceId`. */
function mergeEntries(existing: ResumeEntry[], fresh: ResumeEntry[]): ResumeEntry[] {
  const freshById = new Map(fresh.map((e) => [String(e.sourceId), e]));
  const seen = new Set<string>();
  const merged: ResumeEntry[] = [];

  // Keep surviving entries in their current order, refreshed with fresh data.
  for (const old of existing) {
    const key = String(old.sourceId);
    const updated = freshById.get(key);
    if (updated) {
      merged.push({ ...updated, id: old.id, hidden: old.hidden });
      seen.add(key);
    }
    // else: source removed from the website → drop it.
  }
  // Append newly-found website items (visible by default).
  for (const f of fresh) {
    if (!seen.has(String(f.sourceId))) merged.push(f);
  }
  return merged;
}

/**
 * The document store: every document lives in this browser and nowhere else.
 *
 * @example
 * ```ts
 * const doc = ResumeService.createDocument("cv", new Date().toISOString(), snapshot)
 * ResumeService.save(doc)
 * ```
 */
export const ResumeService = {
  /**
   * Reads every saved document.
   *
   * @returns The stored documents, or an empty list when storage is empty or
   *   unreadable; a broken store reads as no documents rather than a crash, and
   *   a store that does not parse to a list is recorded for `refused` so the
   *   builder can name it.
   */
  list(): ResumeDocument[] {
    refusals.delete(STORAGE_KEY);
    let stored: string | null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      return [];
    }
    if (!stored) return [];
    try {
      const docs = JSON.parse(stored, mend);
      if (!Array.isArray(docs)) throw new TypeError("The saved store is not a list of documents.");
      return docs;
    } catch (e) {
      refusals.set(STORAGE_KEY, { key: STORAGE_KEY, reason: e instanceof Error ? e.message : String(e) });
      return [];
    }
  },

  /**
   * Names the saved store the latest read could not use, so the builder can say
   * which key holds it before a save replaces it.
   *
   * @returns One entry for a store that did not parse to a list, empty otherwise.
   */
  refused(): RefusedCopy[] {
    return [...refusals.values()];
  },

  /**
   * Replaces the whole stored collection.
   *
   * @param docs - Every document, in the order they should be listed.
   *
   * @returns Nothing.
   */
  saveAll(docs: ResumeDocument[]) {
    safeSetItem(STORAGE_KEY, JSON.stringify(docs));
    refusals.delete(STORAGE_KEY);
  },

  /**
   * Finds one stored document.
   *
   * @param id - The document id.
   *
   * @returns The document, or undefined when no document carries that id.
   */
  get(id: string): ResumeDocument | undefined {
    return ResumeService.list().find((d) => d.id === id);
  },

  /**
   * Writes one document, inserting it at the front when it is new.
   *
   * @param doc - The document to persist; its `updatedAt` is stamped here.
   *
   * @returns Nothing.
   */
  save(doc: ResumeDocument) {
    const docs = ResumeService.list();
    const idx = docs.findIndex((d) => d.id === doc.id);
    const next = { ...doc, updatedAt: new Date().toISOString() };
    if (idx >= 0) docs[idx] = next;
    else docs.unshift(next);
    ResumeService.saveAll(docs);
  },

  /**
   * Deletes one document.
   *
   * @param id - The document id; an id that matches nothing is a no-op.
   *
   * @returns Nothing.
   */
  remove(id: string) {
    ResumeService.saveAll(ResumeService.list().filter((d) => d.id !== id));
  },

  /** Create a fresh document of the given kind, populated from the imported
   *  portfolio snapshot (blank when none has been imported yet). */
  createDocument(
    kind: DocumentKind,
    nowIso: string,
    snapshot: PortfolioSnapshot | null
  ): ResumeDocument {
    const now = new Date(nowIso).getTime() || 0;
    const dateLabel = new Date(nowIso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const doc: ResumeDocument = {
      id: newId(now),
      name: `${kind === "cv" ? "CV" : "Resume"}: ${dateLabel}`,
      kind,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastSyncedAt: nowIso,
      personal: buildPersonal(snapshot?.settings ?? {}),
      sections: buildSections(kind, snapshot),
      style: { ...DEFAULT_STYLE },
    };
    return doc;
  },

  /**
   * Deep-copies a document under a new id and name, touching no storage.
   *
   * @param src - The document to copy.
   * @param nowIso - The moment the copy is made.
   *
   * @returns The copy, unsaved.
   */
  cloneDocument(src: ResumeDocument, nowIso: string): ResumeDocument {
    const now = new Date(nowIso).getTime() || 0;
    return {
      ...(JSON.parse(JSON.stringify(src), mend) as ResumeDocument),
      id: newId(now),
      name: `${src.name} (copy)`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  },

  /**
   * Copies a stored document and persists the copy.
   *
   * @param id - The document to duplicate.
   * @param nowIso - The moment the copy is made.
   *
   * @returns The saved copy, or undefined when the source does not exist.
   */
  duplicate(id: string, nowIso: string): ResumeDocument | undefined {
    const src = ResumeService.get(id);
    if (!src) return undefined;
    const copy = ResumeService.cloneDocument(src, nowIso);
    ResumeService.save(copy);
    return copy;
  },

  /** Refresh synced content from the portfolio snapshot; preserve structure
   *  + style. */
  syncFromPortfolio(
    doc: ResumeDocument,
    nowIso: string,
    snapshot: PortfolioSnapshot
  ): ResumeDocument {
    const sections: ResumeSection[] = doc.sections.map((section) => {
      if (section.source !== "synced") return section; // custom untouched
      const fresh = buildEntries(section.kind, snapshot);
      return { ...section, entries: mergeEntries(section.entries, fresh) };
    });
    return {
      ...doc,
      personal: buildPersonal(snapshot.settings),
      sections,
      lastSyncedAt: nowIso,
      updatedAt: nowIso,
    };
  },
};
