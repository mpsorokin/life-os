import { useState } from 'react';
import AccentPicker from '@/app/AccentPicker.tsx';
import ThemeButton from '@/app/ThemeButton.tsx';
import { Dialog, Icon } from '@/shared/ui/index.ts';

// The avatar opens the looks of the planner. There is no sign-in yet.
export default function ProfileButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="bar-button avatar"
        aria-label="Profile"
        aria-haspopup="dialog"
        title="Profile"
        onClick={(event) => {
          // Safari does not focus a clicked button, and the dialog returns the
          // focus to where it was.
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <Icon name="user" />
      </button>
      {open && (
        <Dialog title="Profile" onClose={() => setOpen(false)}>
          <p className="muted">Your data is kept on this device.</p>
          <div className="profile">
            <ThemeButton />
            <fieldset>
              <legend>Planner colour</legend>
              <AccentPicker />
            </fieldset>
          </div>
        </Dialog>
      )}
    </>
  );
}
