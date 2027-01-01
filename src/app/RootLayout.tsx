import { Fragment, useState, type CSSProperties } from 'react';
import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import { ACCENTS, accentStore } from '@/app/accent.ts';
import AccountButton from '@/app/AccountButton.tsx';
import { toggleTheme, useIsDark } from '@/app/theme.ts';
import Recovery from '@/app/Recovery.tsx';
import QuickAdd from '@/app/QuickAdd.tsx';
import Reminders from '@/app/reminders/Reminders.tsx';
import ReviewNotice from '@/app/ReviewNotice.tsx';
import SearchButton from '@/app/SearchButton.tsx';
import { sectionOf } from '@/app/sections.ts';
import UnsavedNotice from '@/app/UnsavedNotice.tsx';
import { usePlannerProblem } from '@/entities/planner/index.ts';
import { HabitEditor } from '@/features/edit-habit/index.ts';
import { MoveTask, TaskEditor } from '@/features/edit-task/index.ts';
import { FocusWatcher } from '@/features/focus-timer/index.ts';
import { TaskTime, TimerBar } from '@/features/track-time/index.ts';
import { formatsStore, useStoredValue } from '@/shared/lib/index.ts';
import { Toast, Icon, NavigationHost } from '@/shared/ui/index.ts';

export default function RootLayout() {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const dark = useIsDark();
  const section = sectionOf(useMatches());
  const accent = ACCENTS[useStoredValue(accentStore)];
  // Labels read the formats while rendering, so a change draws everything anew.
  // The account stays outside: its dialog must not close or lose the focus.
  const formats = JSON.stringify(useStoredValue(formatsStore));
  const problem = usePlannerProblem();
  const style = { '--accent': accent.color } as CSSProperties;
  if (problem)
    return (
      <div className="app" style={style}>
        <Recovery problem={problem} />
        <Toast />
      </div>
    );
  return (
    <div className="app" style={style}>
      <header className="bar">
        <AccountButton />
        <div className="bar-views" ref={setHost} />
        <SearchButton />
        <QuickAdd key={formats} />
        <button
          type="button"
          className="bar-button switch-theme"
          title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Switch theme"
          aria-pressed={dark}
          onClick={toggleTheme}
        >
          <Icon name={dark ? 'sun' : 'moon'} />
        </button>
      </header>
      <Fragment key={formats}>
        <main>
          <UnsavedNotice />
          {section === 'today' && <ReviewNotice />}
          <TimerBar />
          <NavigationHost.Provider value={host}>
            <Outlet
              context={{
                plannerNotice: section === 'planner' && <ReviewNotice />,
              }}
            />
          </NavigationHost.Provider>
        </main>
        <TaskEditor extra={(task) => <TaskTime task={task} />} />
        <MoveTask />
        <HabitEditor dark={dark} />
        <Reminders />
      </Fragment>
      <FocusWatcher />
      <Toast />
      <ScrollRestoration />
    </div>
  );
}
