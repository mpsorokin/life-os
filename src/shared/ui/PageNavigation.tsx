import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

// Let each page own its navigation and keep its route context in the shared toolbar.
import { NavigationHost } from './navigationHost.ts';
export function PageNavigation({ children }: { children: ReactNode }) {
  const host = useContext(NavigationHost);
  return host ? createPortal(children, host) : children;
}
