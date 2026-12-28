// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { initialPreferences, readPreferences } from './appearance.ts';
import {
  changeDocument,
  openDocument,
  readReading,
  readingRows,
  readingFromRows,
  readingStore,
  stateOf,
} from './state.ts';

it('keeps valid settings when another field is unknown or out of range', () => {
  expect(
    readPreferences({
      font: 'Onest',
      theme: 'Night',
      size: 24,
      padding: -1,
      ink: 'unknown',
      columns: 9,
      ruling: 'yes',
    }),
  ).toEqual({
    ...initialPreferences,
    font: 'Onest',
    theme: 'Night',
    size: 24,
  });
});

it('retains personal presets and document overrides with the reading profile', () => {
  const prefs = readPreferences({
    font: 'Dancing Script',
    theme: 'Lined',
    margin: 'Left',
    ink: 'Navy',
  });
  const state = {
    ...readReading(null),
    speed: 1.25 as const,
    overrides: { story: prefs },
    styles: [{ name: 'My style', prefs }],
  };
  expect(readingFromRows('owner', readingRows('owner', state))).toEqual(state);
  expect(readReading({ ...state, speed: 9 }).speed).toBe(1);
  expect(() =>
    readReading({ ...state, overrides: { '../story': prefs } }),
  ).toThrow();
});

it('prepares only user data for stable per-document upserts', () => {
  changeDocument('newspaper', { favorite: true });
  expect(stateOf(readingStore.get(), 'newspaper').status).toBe('Unread');
  openDocument('newspaper');
  changeDocument('newspaper', {
    position: 0.3,
    read: 0.5,
    heard: { part: 17, of: 40 },
    bookmarks: [{ label: 'Section', position: 0.25 }],
  });
  const state = readReading(JSON.parse(JSON.stringify(readingStore.get())));
  expect(stateOf(state, 'newspaper').read).toBe(0.5);
  const rows = readingRows('owner', state);
  expect(readingFromRows('owner', rows)).toEqual(state);
  expect(() => readingFromRows('other', rows)).toThrow('another account');
  expect(rows.reading_preferences.last_document_id).toBe('newspaper');
  expect(rows.reading_documents).toHaveLength(1);
  expect(rows.reading_documents[0]).toMatchObject({
    user_id: 'owner',
    document_id: 'newspaper',
    status: 'Reading',
    favorite: true,
    position: 0.3,
    bookmarks: [{ label: 'Section', position: 0.25 }],
  });
  expect(() =>
    readReading({ ...state, documents: { newspaper: { position: -1 } } }),
  ).toThrow();
});

it('takes the place in the document for the progress of older data', () => {
  changeDocument('old', { position: 0.4 });
  const old = { ...stateOf(readingStore.get(), 'old'), read: undefined };
  const state = readReading({ ...readingStore.get(), documents: { old } });
  expect(stateOf(state, 'old').read).toBe(0.4);
});

it('drops a sentence that cannot be there and keeps the rest', () => {
  changeDocument('story', { position: 0.4, heard: { part: 40, of: 40 } });
  const doc = stateOf(readReading(readingStore.get()), 'story');
  expect(doc.position).toBe(0.4);
  expect(doc.heard).toBeUndefined();
});

it('knows the day a text was completed, whatever is changed later', () => {
  vi.useFakeTimers({ now: 1000 });
  changeDocument('essay', { status: 'Completed' });
  vi.setSystemTime(2000);
  changeDocument('essay', { favorite: true, openedAt: 2000 });
  expect(stateOf(readingStore.get(), 'essay')).toMatchObject({
    completedAt: 1000,
    updatedAt: 2000,
  });
  const rows = readingRows('owner', readingStore.get());
  expect(stateOf(readingFromRows('owner', rows), 'essay').completedAt).toBe(
    1000,
  );
  changeDocument('essay', { status: 'Reading' });
  expect(stateOf(readingStore.get(), 'essay').completedAt).toBeUndefined();
  vi.setSystemTime(3000);
  changeDocument('essay', { status: 'Completed' });
  expect(stateOf(readingStore.get(), 'essay').completedAt).toBe(3000);
  vi.useRealTimers();
});

it('takes the last change for the completion of older data', () => {
  const old = {
    ...stateOf(readingStore.get(), 'old'),
    status: 'Completed',
    updatedAt: 500,
  };
  const state = readReading({ ...readingStore.get(), documents: { old } });
  expect(stateOf(state, 'old').completedAt).toBe(500);
});
