import { readManifest, splitDocument } from '@/entities/reading/index.ts';
import { inDatabase } from '@/shared/lib/index.ts';

export const contentUrl = (path: string) =>
  import.meta.env.BASE_URL + 'library/' + path;

const WAIT = 10_000; // ms

export interface Content<T> {
  data: T;
  notice: string;
}

const savedText = (url: string) =>
  inDatabase<string>(['library'], 'readonly', (use) =>
    use('library').get(url),
  ).catch(() => undefined);
const saveText = (url: string, text: string) =>
  inDatabase(['library'], 'readwrite', (use) =>
    use('library').put(text, url),
  ).then(
    () => true,
    () => false,
  );

// A saved copy that cannot be read any more is no copy.
function readCopy<T>(text: string | undefined, parse: (text: string) => T) {
  if (text === undefined) return null;
  try {
    return { text, data: parse(text) };
  } catch {
    return null;
  }
}

// What was opened before is shown at once from its saved copy, `onCopy`, and the network
// only brings a newer one. Null: there is no such content any more.
export async function loadContent<T>(
  path: string,
  parse: (text: string) => T,
  signal: AbortSignal,
  onCopy: (content: Content<T>) => void,
): Promise<Content<T> | null> {
  const url = contentUrl(path);
  const copy = readCopy(await savedText(url), parse);
  signal.throwIfAborted();
  if (copy) onCopy({ data: copy.data, notice: '' });
  try {
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(WAIT)]),
      cache: 'no-cache',
    });
    if (response.status === 404 || response.status === 410) return null;
    if (!response.ok) throw new Error('Unavailable');
    const text = await response.text();
    // The same data again draws nothing anew.
    if (copy?.text === text) return { data: copy.data, notice: '' };
    const data = parse(text);
    const isSaved = await saveText(url, text);
    return { data, notice: isSaved ? '' : 'Offline storage unavailable.' };
  } catch (error) {
    if (signal.aborted || !copy) throw error;
    return {
      data: copy.data,
      notice: 'Showing a saved copy. The latest version is unavailable.',
    };
  }
}

export const catalog = (source: string) => readManifest(JSON.parse(source));
export const markdown = (source: string) => splitDocument(source).body;
