// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readingStore, readReading } from '@/entities/reading/index.ts';
import { usePosition } from './usePosition.ts';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  readingStore.set(readReading(null));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function Page() {
  const { article, goTo } = usePosition('text');
  return (
    <div>
      <nav className="reader-toolbar" />
      <aside />
      <article ref={article} />
      <button type="button" onClick={() => goTo(0.5)}>
        Middle
      </button>
    </div>
  );
}

it('leaves room for the toolbar, not for the contents beside the text', () => {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(
    function (this: Element) {
      return this.tagName === 'NAV' ? 60 : 600;
    },
  );
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(3000);
  const scrollTo = vi.spyOn(window, 'scrollTo').mockReturnValue();
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'Middle' }));
  const length = 3000 - window.innerHeight + 60;
  expect(scrollTo).toHaveBeenLastCalledWith(0, length / 2 - 60);
});
