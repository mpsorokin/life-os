import type { CSSProperties } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { ACCENTS, accentStore } from '@/app/accent.ts';
import AccentPicker from '@/app/AccentPicker.tsx';
import ExampleNotice from '@/app/ExampleNotice.tsx';
import MainNav from '@/app/MainNav.tsx';
import ThemeButton from '@/app/ThemeButton.tsx';
import { useStoredValue } from '@/shared/lib/index.ts';

export default function RootLayout() {
  const accent = ACCENTS[useStoredValue(accentStore)];
  return (
    <div className="app" style={{ '--accent': accent.color } as CSSProperties}>
      <header className="bar">
        <MainNav />
        <div className="looks">
          <ThemeButton />
          <AccentPicker />
        </div>
      </header>
      <main>
        <ExampleNotice />
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
