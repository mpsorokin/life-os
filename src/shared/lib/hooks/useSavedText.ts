import { useEffect, useRef, useState } from 'react';

const PAUSE_MS = 600;

// A text that is stored after a pause in typing, and at once when the field is
// left, goes away or the page is closed.
export function useSavedText(saved: string, save: (text: string) => void) {
  const [typed, setTyped] = useState<string | null>(null); // not stored yet
  const waiting = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const store = () => {
    clearTimeout(timer.current);
    const text = waiting.current;
    waiting.current = null;
    if (text === null) return;
    save(text);
    setTyped(null);
  };
  const latest = useRef(store);
  useEffect(() => {
    latest.current = store;
  });
  useEffect(() => {
    const flush = () => latest.current();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      flush();
    };
  }, []);

  return {
    text: typed ?? saved,
    isWaiting: typed !== null,
    store,
    change: (value: string) => {
      setTyped(value);
      waiting.current = value;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => latest.current(), PAUSE_MS);
    },
  };
}
