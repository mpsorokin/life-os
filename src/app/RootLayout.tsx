import { Fragment, type CSSProperties } from 'react';
import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import { ACCENTS, accentStore } from '@/app/accent.ts';
import AccountButton from '@/app/AccountButton.tsx';
import ExampleNotice from '@/app/ExampleNotice.tsx';
import MainNav from '@/app/MainNav.tsx';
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
import { Toast } from '@/shared/ui/index.ts';

export default function RootLayout() {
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
        <MainNav />
        <QuickAdd key={formats} />
        <SearchButton />
        <AccountButton />
      </header>
      <Fragment key={formats}>
        <main>
          <UnsavedNotice />
          <ExampleNotice />
          {section === 'today' && <ReviewNotice />}
          <TimerBar />
          <Outlet
            context={{
              plannerNotice: section === 'planner' && <ReviewNotice />,
            }}
          />
        </main>
        <TaskEditor extra={(task) => <TaskTime task={task} />} />
        <MoveTask />
        <HabitEditor />
        <Reminders />
      </Fragment>
      <FocusWatcher />
      <Toast />
      <ScrollRestoration />
    </div>
  );
}
