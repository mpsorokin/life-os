import { useEffect, useState } from 'react';
import type { DocumentInfo } from './content.ts';
import { catalog, loadContent } from './load.ts';

// For pages that need just the catalog. Show the saved copy while checking for updates.
export function useCatalog(enabled = true): DocumentInfo[] {
  const [docs, setDocs] = useState<DocumentInfo[]>([]);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    const show = (content: { data: DocumentInfo[] } | null) => {
      if (!signal.aborted) setDocs(content?.data ?? []);
    };
    loadContent('manifest.json', catalog, signal, show).then(show, () => {});
    return () => controller.abort();
  }, [enabled]);
  return docs;
}
