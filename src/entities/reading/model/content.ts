// Pure checks shared by the Node indexer and the browser.
export type DocumentInfo = {
  id: string;
  title: string;
  description: string;
  language: string;
  category: string;
  level: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  path: string;
  words: number;
  minutes: number;
  audio?: string; // a recording, its path from the library
};

const name = '[a-z0-9]+(?:-[a-z0-9]+)*';
const slug = new RegExp('^' + name + '$');
const file = new RegExp('^(?:' + name + '/)+' + name + '\\.md$');
const recording = new RegExp(
  '^(?:' + name + '/)+' + name + '\\.(?:mp3|m4a|ogg)$',
);
const text = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;
const date = (value: unknown) =>
  text(value) &&
  /^\d{4}-\d\d-\d\d$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;
export const validId = (id: unknown): id is string =>
  text(id) && slug.test(id) && id !== 'constructor';

export function checkDocument(raw: unknown): asserts raw is DocumentInfo {
  if (!raw || typeof raw !== 'object') throw new Error('Expected a document');
  const item = raw as Record<string, unknown>;
  const checks = {
    id: validId(item.id),
    title: text(item.title),
    description: text(item.description),
    language:
      text(item.language) &&
      /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(item.language) &&
      Intl.getCanonicalLocales(item.language).length === 1,
    category: text(item.category) && slug.test(item.category),
    level: text(item.level),
    tags: Array.isArray(item.tags) && item.tags.every(text),
    createdAt: date(item.createdAt),
    updatedAt:
      date(item.updatedAt) && String(item.updatedAt) >= String(item.createdAt),
    path: text(item.path) && file.test(item.path),
    words: Number.isSafeInteger(item.words) && Number(item.words) > 0,
    minutes: Number.isSafeInteger(item.minutes) && Number(item.minutes) > 0,
    audio:
      item.audio === undefined ||
      (text(item.audio) && recording.test(item.audio)),
  };
  for (const [key, ok] of Object.entries(checks))
    if (!ok) throw new Error('Missing or invalid ' + key);
  for (const key of Object.keys(item))
    if (!Object.hasOwn(checks, key)) throw new Error('Unexpected field ' + key);
}

export function readManifest(raw: unknown): DocumentInfo[] {
  if (!Array.isArray(raw)) throw new Error('Expected an array');
  const ids = new Set<string>();
  return raw.map((item: unknown) => {
    checkDocument(item);
    if (ids.has(item.id))
      throw new Error('Duplicate id ' + item.id + ' in ' + item.path);
    ids.add(item.id);
    return item;
  });
}

export function splitDocument(source: string) {
  const header = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n/.exec(source);
  if (!header?.[1]) throw new Error('Missing YAML front matter');
  const body = source.slice(header[0].length).trimEnd();
  if (!body.trim()) throw new Error('Empty document');
  return { yaml: header[1], body };
}
