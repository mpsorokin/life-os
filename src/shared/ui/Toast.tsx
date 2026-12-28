import { useEffect } from 'react';
import { useStoredValue } from '@/shared/lib/index.ts';
import { hideToast, toastStore } from './toastStore.ts';

const SHOW_MS = 10_000;

// A message at the bottom: what happened and, if possible, an undo button.
export function Toast() {
  const message = useStoredValue(toastStore);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hideToast, SHOW_MS);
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
              className="link-button"
              onClick={() => {
                message.undo?.();
                hideToast();
              }}
            >
              Undo
            </button>
          )}
        </p>
      )}
    </div>
  );
}
