import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { courseStore, withoutCourseTexts } from '@/entities/planner/index.ts';
import {
  catalog,
  loadContent,
  markdown,
  type Content,
} from '@/entities/reading/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { keepSeen } from '../model/place.ts';
import { useLibraryBack } from '../model/useLibraryBack.ts';
import './reading.css'; // before the styles of the library, which build on it
import Library from './Library.tsx';

const Reader = lazy(() => import('./Reader.tsx'));
const loading = (
  <p role="status" className="card">
    Loading reading material…
  </p>
);
function BackToLibrary() {
  const back = useLibraryBack();
  return (
    <Link className="reading-link" {...back.link}>
      Back to library
    </Link>
  );
}
function Missing() {
  return (
    <section className="card">
      <h1>Document not found</h1>
      <p className="muted">This material may have moved or been removed.</p>
      <BackToLibrary />
    </section>
  );
}
function Resource<T>({
  path,
  parse,
  children,
}: {
  path: string;
  parse: (source: string) => T;
  children: (data: T) => ReactNode;
}) {
  const [result, setResult] = useState<Content<T> | null | 'error'>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void loadContent(path, parse, signal, setResult).then(
      (response) => {
        if (!signal.aborted) setResult(response);
      },
      () => {
        if (!signal.aborted) setResult('error');
      },
    );
    return () => controller.abort();
  }, [path, parse, attempt]);
  if (result === undefined) return loading;
  if (result === null && path !== 'manifest.json') return <Missing />;
  if (!result || result === 'error')
    return (
      <section className="card" role="alert">
        <h1>
          Could not load{' '}
          {path === 'manifest.json' ? 'the library' : 'this document'}
        </h1>
        <p className="muted">Check your connection and try again.</p>
        <div className="reading-row">
          <button
            className="btn"
            onClick={() => {
              setResult(undefined);
              retry(attempt + 1);
            }}
          >
            Try again
          </button>
          {path !== 'manifest.json' && <BackToLibrary />}
        </div>
      </section>
    );
  return (
    <>
      {result.notice && (
        <p role="status" className="notice">
          {result.notice}
        </p>
      )}
      {children(result.data)}
    </>
  );
}
export default function ReadingPage() {
  const { id } = useParams();
  const { texts } = useStoredValue(courseStore);
  // Opened from the search over everything, not from a row of the list
  useEffect(() => {
    if (id) keepSeen();
  }, [id]);
  return (
    <Resource path="manifest.json" parse={catalog}>
      {(docs) => {
        // A hidden text still opens by its address, from the roadmap or a link.
        if (!id)
          return <Library docs={texts ? docs : withoutCourseTexts(docs)} />;
        const doc = docs.find((item) => item.id === id);
        if (!doc) return <Missing />;
        return (
          <Suspense fallback={loading}>
            <Resource key={id} path={doc.path} parse={markdown}>
              {(body) => <Reader doc={doc} body={body} />}
            </Resource>
          </Suspense>
        );
      }}
    </Resource>
  );
}
