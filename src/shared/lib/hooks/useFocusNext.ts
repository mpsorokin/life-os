import { useEffect, useRef, type RefObject } from 'react';

// After a change the pressed button may be gone or stand elsewhere. Moves the
// focus to the first of the selectors that is there once the change is drawn.
export function useFocusNext(root: RefObject<HTMLElement | null>) {
  const next = useRef<string[]>([]);
  useEffect(() => {
    const [target] = next.current.flatMap(
      (selector) => root.current?.querySelector<HTMLElement>(selector) ?? [],
    );
    next.current = [];
    target?.focus();
  });
  return (...selectors: string[]) => {
    next.current = selectors;
  };
}
