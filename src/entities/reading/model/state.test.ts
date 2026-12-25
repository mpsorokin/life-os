// @vitest-environment jsdom
import { expect, it } from 'vitest';
import {
  changeDocument,
  openDocument,
  readReading,
  readingRows,
  readingFromRows,
  readingStore,
  stateOf,
} from './state.ts';

it('prepares only user data for stable per-document upserts', () => {
  changeDocument('newspaper', { favorite: true });
  expect(stateOf(readingStore.get(), 'newspaper').status).toBe('Unread');
  openDocument('newspaper');
  changeDocument('newspaper', {
    position: 0.3,
    bookmarks: [{ label: 'Section', position: 0.25 }],
  });
  const state = readReading(JSON.parse(JSON.stringify(readingStore.get())));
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
