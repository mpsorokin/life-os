import { useEffect, useState } from 'react';
import { Icon, lazyDialog } from '@/shared/ui/index.ts';

const SearchDialog = lazyDialog(() => import('@/app/SearchDialog.tsx'));

// Ctrl+Shift+F or ⌘⇧F does the same, unless another dialog is open.
export default function SearchButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        !(event.ctrlKey || event.metaKey) ||
        !event.shiftKey ||
        event.code !== 'KeyF'
      )
        return;
      event.preventDefault();
      if (!document.querySelector('dialog[open]')) setOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        className="bar-button search-toggle"
        aria-label="Search"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+Shift+F Meta+Shift+F"
        title="Search (Ctrl+Shift+F)"
        onClick={(event) => {
          // Safari does not focus a clicked button, and the dialog returns the
          // focus to where it was.
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <Icon name="search" />
        <span>Search</span>
        <kbd>
          {/mac|iphone|ipad/i.test(navigator.userAgent)
            ? 'Cmd Shift F'
            : 'Ctrl Shift F'}
        </kbd>
      </button>
      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  );
}
