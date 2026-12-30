import { useEffect, useState } from 'react';
import { courseStore, withoutCourseTexts } from '@/entities/planner/index.ts';
import {
  catalog,
  loadContent,
  type DocumentInfo,
} from '@/entities/reading/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';

// The texts of the library for a search: at once from the saved copy, then the latest.
// Without either there are none, and the rest is found all the same.
export function useDocuments(): DocumentInfo[] {
  const [docs, setDocs] = useState<DocumentInfo[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const show = (content: { data: DocumentInfo[] } | null) => {
      if (content && !signal.aborted) setDocs(content.data);
    };
    loadContent('manifest.json', catalog, signal, show).then(show, () => {});
    return () => controller.abort();
  }, []);
  return useStoredValue(courseStore).texts ? docs : withoutCourseTexts(docs);
}
