import { useEffect } from 'react';
import { useStoredValue } from '@/shared/lib/index.ts';
import { finishTimer, timerStore } from '../model.ts';

// Ends the session on time on any page.
export function FocusWatcher() {
  const { endsAt } = useStoredValue(timerStore);
  useEffect(() => {
    if (endsAt === null) return;
    // Background tabs slow timers down, so check the clock again on return.
    const check = () => {
      if (Date.now() >= endsAt) finishTimer();
    };
    const timer = setTimeout(check, Math.max(0, endsAt - Date.now()) + 50);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [endsAt]);
  return null;
}
