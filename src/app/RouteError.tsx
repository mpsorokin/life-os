import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { isChunkLoadError, reloadOnce } from '@/shared/lib/index.ts';

// Вместо страницы, которая не загрузилась. Если вышла новая версия,
// страница перезагрузится сама.
export default function RouteError() {
  const error = useRouteError();
  useEffect(() => {
    if (isChunkLoadError(error)) reloadOnce();
    else console.error(error);
  }, [error]);

  return (
    <main className="app-message" role="alert">
      <p className="hand">Страница не открылась</p>
      <p>Проверьте сеть и попробуйте ещё раз.</p>
      <button
        type="button"
        className="btn"
        onClick={() => window.location.reload()}
      >
        Обновить
      </button>
    </main>
  );
}
