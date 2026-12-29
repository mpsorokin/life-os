import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';
import { usePrintName } from '@/shared/lib/index.ts';
import { Dialog, Icon, IconButton } from '@/shared/ui/index.ts';

// On a phone: what is done with a plan now and then, behind one button. `name` becomes the
// name of the printed file.
export default function WeekMenu({ name }: { name: string }) {
  usePrintName(name);
  const { search } = useLocation();
  const [isOpen, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <IconButton
        icon="ellipsis"
        label="More of the plan"
        aria-haspopup="dialog"
        onClick={(event) => {
          // Safari does not focus a clicked button, and the dialog returns the focus.
          event.currentTarget.focus();
          setOpen(true);
        }}
      />
      {isOpen && (
        <Dialog title="Plan" onClose={close}>
          <div className="week-menu">
            <Link to={{ pathname: PATHS.review, search }}>
              <Icon name="clipboard-check" />
              Weekly review
            </Link>
            <Link to={{ pathname: PATHS.templates, search }}>
              <Icon name="file-text" />
              Templates
            </Link>
            <button
              type="button"
              onClick={() => {
                flushSync(close); // the page is printed without the menu
                window.print();
              }}
            >
              <Icon name="printer" />
              Print or PDF
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
