import { lazy, Suspense, useState, type ComponentType } from 'react';
import { loadAhead } from '@/shared/lib/index.ts';

// A dialog in a file of its own, loaded after the first screen. Once it is there it
// opens in the same step as the press: iPhones show the keyboard only for a field
// that gets the focus right then.
export function lazyDialog<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
): ComponentType<P> {
  let loaded: ComponentType<P> | undefined;
  const loadOnce = async () => {
    const file = await load();
    loaded = file.default;
    return file;
  };
  const Late = lazy(loadOnce);
  loadAhead(loadOnce);
  return function LazyDialog(props: P) {
    // The same one until it closes, or what is typed in it would be lost.
    const [Shown] = useState<ComponentType<P>>(() => loaded ?? Late);
    return (
      <Suspense>
        <Shown {...props} />
      </Suspense>
    );
  };
}
