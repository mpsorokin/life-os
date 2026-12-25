import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { isChunkLoadError, reloadOnce } from '@/shared/lib/index.ts';

// Shown instead of a page that failed to load. If a new version is out,
// the page reloads itself.
export default function RouteError() {
  const error = useRouteError();
  useEffect(() => {
    if (isChunkLoadError(error)) reloadOnce();
    else console.error(error);
  }, [error]);

  return (
    <main className="app-message" role="alert">
      <p className="hand">The page did not open</p>
      <p>Check your connection and try again.</p>
      <button
        type="button"
        className="btn"
        onClick={() => window.location.reload()}
      >
        Reload
      </button>
    </main>
  );
}
