import { isRecord, storedValue } from '@/shared/lib/index.ts';
import { validId } from './content.ts';

export const statuses = ['Unread', 'Reading', 'Completed'] as const;
export type Status = (typeof statuses)[number];
export type Preferences = {
  font: 'Serif' | 'Onest' | 'Mono';
  size: number;
  spacing: number;
  width: number;
  theme: 'Auto' | 'Paper' | 'Night';
};
export type DocumentState = {
  status: Status;
  position: number;
  favorite: boolean;
  bookmarks: { position: number; label: string }[];
  openedAt: number;
  updatedAt: number;
};
export type ReadingState = {
  documents: Record<string, DocumentState>;
  lastId: string | null;
  preferences: Preferences;
  updatedAt: number;
};
export const initialPreferences: Preferences = {
  font: 'Serif',
  size: 20,
  spacing: 1.75,
  width: 720,
  theme: 'Auto',
};
const unread: DocumentState = {
  status: 'Unread',
  position: 0,
  favorite: false,
  bookmarks: [],
  openedAt: 0,
  updatedAt: 0,
};
const between = (n: unknown, min: number, max: number) =>
  typeof n === 'number' && n >= min && n <= max;
const position = (n: unknown) => between(n, 0, 1);
const time = (n: unknown) => between(n, 0, 8.64e15);
function validDocument(value: unknown) {
  return (
    isRecord(value) &&
    statuses.some((s) => s === value.status) &&
    position(value.position) &&
    typeof value.favorite === 'boolean' &&
    time(value.openedAt) &&
    time(value.updatedAt) &&
    Array.isArray(value.bookmarks) &&
    value.bookmarks.every(
      (b: unknown) =>
        isRecord(b) && position(b.position) && typeof b.label === 'string',
    )
  );
}

export function readReading(raw: unknown): ReadingState {
  if (raw === null)
    return {
      documents: {},
      lastId: null,
      preferences: initialPreferences,
      updatedAt: 0,
    };
  const prefs = isRecord(raw) ? raw.preferences : null;
  if (
    !isRecord(raw) ||
    !isRecord(raw.documents) ||
    !time(raw.updatedAt) ||
    !(raw.lastId === null || validId(raw.lastId)) ||
    !Object.entries(raw.documents).every(
      ([id, value]) => validId(id) && validDocument(value),
    ) ||
    !isRecord(prefs) ||
    typeof prefs.font !== 'string' ||
    !['Serif', 'Onest', 'Mono'].includes(prefs.font) ||
    typeof prefs.theme !== 'string' ||
    !['Auto', 'Paper', 'Night'].includes(prefs.theme) ||
    !between(prefs.size, 16, 32) ||
    !between(prefs.spacing, 1.3, 2.2) ||
    !between(prefs.width, 520, 960)
  )
    throw new Error('The reading data is damaged.');
  return raw as ReadingState;
}

export const readingStore = storedValue('reading', readReading);
export const stateOf = (state: ReadingState, id: string): DocumentState =>
  state.documents[id] ?? unread;

// This is the write boundary for the local store and a future sync adapter.
export function changeDocument(id: string, patch: Partial<DocumentState>) {
  const state = readingStore.get();
  const now = Date.now();
  const record = { ...stateOf(state, id), ...patch, updatedAt: now };
  readingStore.set({
    ...state,
    documents: { ...state.documents, [id]: record },
    ...(patch.openedAt ? { lastId: id, updatedAt: now } : {}),
  });
}
export function openDocument(id: string) {
  const { status } = stateOf(readingStore.get(), id);
  changeDocument(id, {
    openedAt: Date.now(),
    status: status === 'Unread' ? 'Reading' : status,
  });
}
export function setPreferences(preferences: Preferences) {
  readingStore.set({
    ...readingStore.get(),
    preferences,
    updatedAt: Date.now(),
  });
}

export function readingRows(userId: string, state: ReadingState) {
  return {
    reading_preferences: {
      user_id: userId,
      last_document_id: state.lastId,
      preferences: state.preferences,
      updated_at: new Date(state.updatedAt).toISOString(),
    },
    reading_documents: Object.entries(state.documents).map(([id, d]) => ({
      user_id: userId,
      document_id: id,
      status: d.status,
      position: d.position,
      favorite: d.favorite,
      bookmarks: d.bookmarks,
      opened_at: d.openedAt ? new Date(d.openedAt).toISOString() : null,
      updated_at: new Date(d.updatedAt).toISOString(),
    })),
  };
}

// Convert a complete snapshot after sign-in. Never apply another user's rows.
export function readingFromRows(
  userId: string,
  rows: ReturnType<typeof readingRows>,
): ReadingState {
  const profile = rows.reading_preferences;
  if (
    profile.user_id !== userId ||
    rows.reading_documents.some((row) => row.user_id !== userId)
  )
    throw new Error('Reading data belongs to another account.');
  return readReading({
    lastId: profile.last_document_id,
    preferences: profile.preferences,
    updatedAt: Date.parse(profile.updated_at),
    documents: Object.fromEntries(
      rows.reading_documents.map((row) => [
        row.document_id,
        {
          status: row.status,
          position: row.position,
          favorite: row.favorite,
          bookmarks: row.bookmarks,
          openedAt: row.opened_at === null ? 0 : Date.parse(row.opened_at),
          updatedAt: Date.parse(row.updated_at),
        },
      ]),
    ),
  });
}
