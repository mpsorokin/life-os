import { courseStore, withoutCourseTexts } from '@/entities/planner/index.ts';
import { useCatalog, type DocumentInfo } from '@/entities/reading/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';

// The texts of the library for a search: at once from the saved copy, then the latest.
// Without either there are none, and the rest is found all the same.
export function useDocuments(): DocumentInfo[] {
  const docs = useCatalog();
  return useStoredValue(courseStore).texts ? docs : withoutCourseTexts(docs);
}
