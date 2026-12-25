import { Fragment, type CSSProperties } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { ACCENTS, accentStore } from '@/app/accent.ts';
import AccountButton from '@/app/AccountButton.tsx';
import ExampleNotice from '@/app/ExampleNotice.tsx';
import MainNav from '@/app/MainNav.tsx';
import QuickAdd from '@/app/QuickAdd.tsx';
import SearchButton from '@/app/SearchButton.tsx';
import { HabitEditor } from '@/features/edit-habit/index.ts';
import { TaskEditor } from '@/features/edit-task/index.ts';
import { FocusWatcher } from '@/features/focus-timer/index.ts';
import { TaskTime, TimerBar } from '@/features/track-time/index.ts';
import { formatsStore, useStoredValue } from '@/shared/lib/index.ts';
import { Toast } from '@/shared/ui/index.ts';

export default function RootLayout() {
  const accent = ACCENTS[useStoredValue(accentStore)];
  // Labels read the formats while rendering, so a change draws everything anew.
  // The account stays outside: its dialog must not close or lose the focus.
  const formats = JSON.stringify(useStoredValue(formatsStore));
  return (
    <div className="app" style={{ '--accent': accent.color } as CSSProperties}>
      <header className="bar">
        <MainNav />
        <QuickAdd key={formats} />
        <SearchButton />
        <AccountButton />
      </header>
      <Fragment key={formats}>
        <main>
          <ExampleNotice />
          <TimerBar />
          <Outlet />
        </main>
        <TaskEditor extra={(task) => <TaskTime task={task} />} />
        <HabitEditor />
      </Fragment>
      <FocusWatcher />
      <Toast />
      <ScrollRestoration />
    </div>
  );
}
