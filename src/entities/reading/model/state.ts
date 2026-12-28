import {
  isBoolean,
  isRecord,
  oneOf,
  readFields,
  storedValue,
} from '@/shared/lib/index.ts';
import { validId } from './content.ts';
import {
  initialPreferences,
  readPreferences,
  type Preferences,
  type Preset,
} from './appearance.ts';
import { statuses, type Status } from './rules.ts';
import { readShelves, type Shelf } from './shelves.ts';

export type DocumentState = {
  status: Status;
  position: number; // the place in the whole document
  read: number; // how much of the text before the vocabulary
  // The sentence that is read aloud next, how many there were and how it begins: in a
  // text that has changed since it is found by its words
  heard?: { part: number; of: number; text?: string };
  favorite: boolean;
  bookmarks: { position: number; label: string }[];
  openedAt: number;
  completedAt?: number; // only while it is completed
  updatedAt: number;
};
// How fast a text is read aloud
export const speeds = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export type Speed = (typeof speeds)[number];
export type ReadingState = {
  speed: Speed;
  documents: Record<string, DocumentState>;
  lastId: string | null;
  preferences: Preferences;
  overrides: Record<string, Preferences>;
  styles: Preset[];
  shelves: Shelf[];
  shelfFolded: boolean; // the shelf of started books
  updatedAt: number;
};
const unread: DocumentState = {
  status: 'Unread',
  position: 0,
  read: 0,
  favorite: false,
  bookmarks: [],
  openedAt: 0,
  updatedAt: 0,
};
const between = (n: unknown, min: number, max: number) =>
  typeof n === 'number' && n >= min && n <= max;
const position = (n: unknown) => between(n, 0, 1);
const time = (n: unknown) => between(n, 0, 8.64e15);
const isHeard = (value: unknown): value is DocumentState['heard'] =>
  isRecord(value) &&
  Number.isInteger(value.part) &&
  Number.isInteger(value.of) &&
  between(value.part, 0, Number(value.of) - 1) &&
  (value.text === undefined || typeof value.text === 'string');
function validDocument(value: unknown) {
  return (
    isRecord(value) &&
    statuses.some((s) => s === value.status) &&
    position(value.position) &&
    position(value.read ?? 0) &&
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
      speed: 1,
      documents: {},
      lastId: null,
      preferences: initialPreferences,
      overrides: {},
      styles: [],
      shelves: readShelves(undefined),
      shelfFolded: false,
      updatedAt: 0,
    };
  if (
    !isRecord(raw) ||
    !isRecord(raw.documents) ||
    !time(raw.updatedAt) ||
    !(raw.lastId === null || validId(raw.lastId)) ||
    !Object.entries(raw.documents).every(
      ([id, value]) => validId(id) && validDocument(value),
    ) ||
    !isRecord(raw.overrides ?? {}) ||
    !Array.isArray(raw.styles ?? [])
  )
    throw new Error('The reading data is damaged.');
  // Before `read` the progress counted the vocabulary too. Before `completedAt` only the
  // last change was known: the text was completed then or earlier.
  const documents = Object.fromEntries(
    Object.entries(raw.documents as ReadingState['documents']).map(
      ([id, { heard, completedAt, ...doc }]) => [
        id,
        {
          ...doc,
          read: doc.read ?? doc.position,
          ...(isHeard(heard) && { heard }),
          ...(doc.status === 'Completed' && {
            completedAt: time(completedAt) ? completedAt : doc.updatedAt,
          }),
        },
      ],
    ),
  );
  const overrides: Record<string, Preferences> = {};
  if (isRecord(raw.overrides)) {
    for (const [id, prefs] of Object.entries(raw.overrides)) {
      if (!validId(id)) throw new Error('Invalid reading document.');
      overrides[id] = readPreferences(prefs);
    }
  }
  const styles: Preset[] = Array.isArray(raw.styles)
    ? raw.styles.map((item: unknown) => {
        if (
          !isRecord(item) ||
          typeof item.name !== 'string' ||
          !item.name.trim()
        )
          throw new Error('Invalid reading style.');
        return { name: item.name, prefs: readPreferences(item.prefs) };
      })
    : [];
  return {
    ...readFields(
      raw,
      { speed: 1, shelfFolded: false },
      { speed: oneOf(...speeds), shelfFolded: isBoolean },
    ),
    documents,
    lastId: raw.lastId,
    updatedAt: raw.updatedAt as number,
    preferences: readPreferences(raw.preferences),
    overrides,
    styles,
    shelves: readShelves(raw.shelves),
  };
}

export const readingStore = storedValue('reading', readReading);
export const stateOf = (state: ReadingState, id: string): DocumentState =>
  state.documents[id] ?? unread;

// This is the write boundary for the local store and a future sync adapter.
export function changeDocument(id: string, patch: Partial<DocumentState>) {
  const state = readingStore.get();
  const now = Date.now();
  const { completedAt = now, ...before } = stateOf(state, id);
  const record: DocumentState = { ...before, ...patch, updatedAt: now };
  if (record.status === 'Completed') record.completedAt = completedAt;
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
export function updateAppearance(
  patch: Partial<
    Pick<
      ReadingState,
      | 'preferences'
      | 'styles'
      | 'overrides'
      | 'speed'
      | 'shelves'
      | 'shelfFolded'
    >
  >,
) {
  readingStore.set({
    ...readingStore.get(),
    ...patch,
    updatedAt: Date.now(),
  });
}

export function readingRows(userId: string, state: ReadingState) {
  return {
    reading_preferences: {
      user_id: userId,
      last_document_id: state.lastId,
      preferences: {
        ...state.preferences,
        styles: state.styles,
        overrides: state.overrides,
        speed: state.speed,
        shelves: state.shelves,
        shelfFolded: state.shelfFolded,
      },
      updated_at: new Date(state.updatedAt).toISOString(),
    },
    reading_documents: Object.entries(state.documents).map(([id, d]) => ({
      user_id: userId,
      document_id: id,
      status: d.status,
      position: d.position,
      read: d.read,
      heard: d.heard ?? null,
      favorite: d.favorite,
      bookmarks: d.bookmarks,
      opened_at: d.openedAt ? new Date(d.openedAt).toISOString() : null,
      completed_at:
        d.completedAt === undefined
          ? null
          : new Date(d.completedAt).toISOString(),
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
  const { styles, overrides, speed, shelves, shelfFolded, ...preferences } =
    profile.preferences;
  return readReading({
    lastId: profile.last_document_id,
    preferences,
    styles,
    overrides,
    speed,
    shelves,
    shelfFolded,
    updatedAt: Date.parse(profile.updated_at),
    documents: Object.fromEntries(
      rows.reading_documents.map((row) => [
        row.document_id,
        {
          status: row.status,
          position: row.position,
          read: row.read,
          heard: row.heard,
          favorite: row.favorite,
          bookmarks: row.bookmarks,
          openedAt: row.opened_at === null ? 0 : Date.parse(row.opened_at),
          completedAt:
            row.completed_at === null
              ? undefined
              : Date.parse(row.completed_at),
          updatedAt: Date.parse(row.updated_at),
        },
      ]),
    ),
  });
}
