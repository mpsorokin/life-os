import { readManifest, splitDocument } from '@/entities/reading/index.ts';
import { inDatabase } from '@/shared/lib/index.ts';

export const contentUrl = (path: string) =>
  import.meta.env.BASE_URL + 'library/' + path;
export async function loadContent<T>(
  path: string,
  parse: (text: string) => T,
  signal: AbortSignal,
) {
  const url = contentUrl(path);
  try {
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      cache: 'no-cache',
    });
    if (response.status === 404 || response.status === 410) return null;
    if (!response.ok) throw new Error('Unavailable');
    const text = await response.text();
    const data = parse(text);
    const saved = await inDatabase(['library'], 'readwrite', (use) =>
      use('library').put(text, url),
    ).then(
      () => true,
      () => false,
    );
    return { data, notice: saved ? '' : 'Offline storage unavailable.' };
  } catch (error) {
    if (signal.aborted) throw error;
    const copy = await inDatabase<string>(['library'], 'readonly', (use) =>
      use('library').get(url),
    );
    if (!copy) throw error;
    return {
      data: parse(copy),
      notice: 'Showing a saved copy. The latest version is unavailable.',
    };
  }
}
export const catalog = (source: string) => readManifest(JSON.parse(source));
export const markdown = (source: string) => splitDocument(source).body;
