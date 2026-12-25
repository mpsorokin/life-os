import { useEffect } from 'react';

// Brings an element found by search into view and moves the focus to it. With a
// `key` of the address it does so again when the same one is asked for again.
export function useReveal(id: string | null, key?: string): void {
  useEffect(() => {
    const element = id === null ? null : document.getElementById(id);
    element?.scrollIntoView({ block: 'nearest' });
    element?.focus({ preventScroll: true });
  }, [id, key]);
}
