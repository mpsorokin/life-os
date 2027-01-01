import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router';
import MainNav from '@/app/MainNav.tsx';
import Avatar from '@/app/Avatar.tsx';
import type { SectionId } from '@/app/settings/sections.ts';
import ThemeButton from '@/app/ThemeButton.tsx';
import '@/app/account.css';
import { profileStore } from '@/entities/account/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Dialog, Icon, type IconName } from '@/shared/ui/index.ts';

// The settings are loaded when the menu opens, so they are there by the time one
// of them is chosen.
const loadSettings = () => import('@/app/settings/SettingsDialog.tsx');
const SettingsDialog = lazy(loadSettings);

type Opened = 'menu' | { section: SectionId | null };

const LINKS: [section: SectionId | null, icon: IconName, label: string][] = [
  ['profile', 'user', 'My profile'],
  [null, 'sliders', 'Settings'],
  ['data', 'database', 'Data and backup'],
];

// The avatar opens a menu, the menu opens the settings. There is no sign-in yet.
export default function AccountButton() {
  const profile = useStoredValue(profileStore);
  const [open, setOpen] = useState<Opened | null>(null);
  const close = () => setOpen(null);
  // Safari does not focus a clicked button, and the dialog returns the focus to
  // where it was.
  const openFrom = (button: HTMLButtonElement, what: Opened) => {
    button.focus();
    void loadSettings();
    setOpen(what);
  };
  return (
    <>
      <div className="rail">
        <MainNav
          settings={(button) => openFrom(button, { section: null })}
          shortcuts={(button) => openFrom(button, { section: 'shortcuts' })}
        />
        <div className="profile-wrap">
          <button
            type="button"
            className="bar-button profile-menu"
            aria-label="My account"
            aria-haspopup="dialog"
            title="My account"
            onClick={(event) => openFrom(event.currentTarget, 'menu')}
          >
            <span className="avatar">
              <Avatar profile={profile} />
            </span>
          </button>
          <span className="profile-caption">
            <b>{profile.name || 'My account'}</b>
            <small>{profile.location || 'On this device'}</small>
          </span>
          <Icon name="chevron-down" />
        </div>
      </div>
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
            <Link to={PATHS.customize} className="account-link" onClick={close}>
              <Icon name="layers" />
              Customize Today
            </Link>
          </div>
        </Dialog>
      )}
      {open !== null && open !== 'menu' && (
        <Suspense>
          <SettingsDialog start={open.section} onClose={close} />
        </Suspense>
      )}
    </>
  );
}
