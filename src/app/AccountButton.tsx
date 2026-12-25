import { useState } from 'react';
import { Link } from 'react-router';
import Avatar from '@/app/Avatar.tsx';
import SettingsDialog from '@/app/settings/SettingsDialog.tsx';
import type { SectionId } from '@/app/settings/sections.ts';
import ThemeButton from '@/app/ThemeButton.tsx';
import { profileStore } from '@/entities/account/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Dialog, Icon, type IconName } from '@/shared/ui/index.ts';

const LINKS: [section: SectionId | null, icon: IconName, label: string][] = [
  ['profile', 'user', 'My profile'],
  [null, 'sliders', 'Settings'],
  ['data', 'database', 'Data and backup'],
];

// The avatar opens a menu, the menu opens the settings. There is no sign-in yet.
export default function AccountButton() {
  const profile = useStoredValue(profileStore);
  const [open, setOpen] = useState<
    'menu' | { section: SectionId | null } | null
  >(null);
  const close = () => setOpen(null);
  return (
    <>
      <button
        type="button"
        className="bar-button avatar"
        aria-label="My account"
        aria-haspopup="dialog"
        title="My account"
        onClick={(event) => {
          // Safari does not focus a clicked button, and the dialog returns the
          // focus to where it was.
          event.currentTarget.focus();
          setOpen('menu');
        }}
      >
        <Avatar profile={profile} />
      </button>
      {open === 'menu' && (
        <Dialog title="My account" onClose={close}>
          <div className="account-menu">
            <div className="account-who">
              <span className="avatar">
                <Avatar profile={profile} />
              </span>
              <p>
                <b>{profile.name || 'No name yet'}</b>
                <span>
                  {['On this device', profile.location]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </p>
            </div>
            <ThemeButton />
            {LINKS.map(([section, icon, label]) => (
              <button
                type="button"
                key={label}
                className="account-link"
                onClick={() => setOpen({ section })}
              >
                <Icon name={icon} />
                {label}
              </button>
            ))}
            <Link to="/?customize" className="account-link" onClick={close}>
              <Icon name="layers" />
              Customize Today
            </Link>
          </div>
        </Dialog>
      )}
      {open !== null && open !== 'menu' && (
        <SettingsDialog start={open.section} onClose={close} />
      )}
    </>
  );
}
