import type { CSSProperties } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { ACCENTS, accentStore } from '@/app/accent.ts';
import AccentPicker from '@/app/AccentPicker.tsx';
import ExampleNotice from '@/app/ExampleNotice.tsx';
import MainNav from '@/app/MainNav.tsx';
import QuickAdd from '@/app/QuickAdd.tsx';
import ThemeButton from '@/app/ThemeButton.tsx';
import { HabitEditor } from '@/features/edit-habit/index.ts';
import { TaskEditor } from '@/features/edit-task/index.ts';
import { FocusWatcher } from '@/features/focus-timer/index.ts';
import { TaskTime, TimerBar } from '@/features/track-time/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Toast } from '@/shared/ui/index.ts';

export default function RootLayout() {
  const accent = ACCENTS[useStoredValue(accentStore)];
  return (
    <div className="app" style={{ '--accent': accent.color } as CSSProperties}>
      <header className="bar">
        <MainNav />
        <QuickAdd />
        <div className="looks">
          <ThemeButton />
          <AccentPicker />
        </div>
      </header>
      <main>
        <ExampleNotice />
        <TimerBar />
        <Outlet />
      </main>
      <TaskEditor extra={(task) => <TaskTime task={task} />} />
      <HabitEditor />
      <FocusWatcher />
      <Toast />
      <ScrollRestoration />
    </div>
  );
}
