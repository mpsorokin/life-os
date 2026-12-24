import { useEffect } from 'react';
import { useStoredValue } from '@/shared/lib/index.ts';
import { toastStore } from './toastStore.ts';

const SHOW_MS = 10_000;

// Сообщение внизу экрана: что произошло и, если можно, «Вернуть».
export function Toast() {
  const message = useStoredValue(toastStore);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => toastStore.set(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <div className="toast" role="status">
      {message && (
        <p>
          {message.text}
          {message.undo && (
            <button
              type="button"
              onClick={() => {
                message.undo?.();
                toastStore.set(null);
              }}
            >
              Вернуть
            </button>
          )}
        </p>
      )}
    </div>
  );
}
