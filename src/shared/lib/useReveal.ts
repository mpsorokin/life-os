import { useEffect } from 'react';

// Brings an element found by search into view and moves the focus to it.
export function useReveal(id: string | null): void {
  useEffect(() => {
    const element = id === null ? null : document.getElementById(id);
    element?.scrollIntoView({ block: 'nearest' });
    element?.focus({ preventScroll: true });
  }, [id]);
}
