import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { newCard, todayStore, type CardKey } from '@/entities/account/index.ts';
import {
  changePlanner,
  shownCountdown,
  toggleTask,
  usePlanner,
} from '@/entities/planner/index.ts';
import { FocusStrip } from '@/features/focus-timer/index.ts';
import { InstallCard } from '@/features/install-app/index.ts';
import { CountdownEditor } from '@/features/edit-countdown/index.ts';
import { StartDay } from '@/features/start-day/index.ts';
import {
  minuteOf,
  useDayParam,
  useNow,
  useReveal,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { fitRows } from '../model/fitRows.ts';
import { useDevice } from '../model/useDevice.ts';
import Card from './cards/Card.tsx';
import Customize from './Customize.tsx';
import DayHero from './DayHero.tsx';
import DaySummary from './DaySummary.tsx';
import './today.css';

// ?customize opens the editor, so the account menu can lead to it from any page.
const EDITING = 'customize';
// ?note comes from search. The note is shown even if its card is not on Today.
const NOTE = 'note';

export default function TodayPage() {
  const now = useNow();
  const { today, day, openDay } = useDayParam();
  const [params, setParams] = useSearchParams();
  const editing = params.has(EDITING);
  const planner = usePlanner(today);
  const device = useDevice();
  const chosen = useStoredValue(todayStore)[device];
  const cards =
    params.has(NOTE) && !chosen.some(({ key }) => key === 'notes')
      ? [newCard('notes'), ...chosen]
      : chosen;
  useReveal(params.has(NOTE) ? `note-${day}` : null, useLocation().key);
  const customize = useRef<HTMLButtonElement>(null);
  const edited = useRef(editing);
  useEffect(() => {
    if (edited.current && !editing)
      customize.current?.focus({ preventScroll: true });
    edited.current = editing;
  }, [editing]);

  const [starting, setStarting] = useState(false);

  const setEditing = (on: boolean) => {
    const next = new URLSearchParams(params);
    if (on) next.set(EDITING, '');
    else next.delete(EDITING);
    void setParams(next, { replace: !on });
  };
  const context = { planner, day, today, now, onOpen: openDay };

  if (editing)
    return (
      <>
        <FocusStrip />
        <Customize
          context={context}
          start={device}
          onClose={() => setEditing(false)}
        />
        <CountdownEditor />
      </>
    );

  // A countdown without events waits for one in the editor, and the time left to
  // the next task belongs to today.
  const isShown = (key: CardKey) =>
    (key !== 'countdown' || shownCountdown(planner) !== null) &&
    (key !== 'next' || day === today);

  return (
    <>
      {!cards.some(({ key }) => key === 'focus') && <FocusStrip />}
      <div className="today-top">
        <DayHero
          planner={planner}
          day={day}
          today={today}
          hour={Math.floor(minuteOf(now) / 60)}
          now={now}
          onOpen={openDay}
          onToggleTask={(id) => changePlanner((p) => toggleTask(p, id))}
          onStart={() => setStarting(true)}
        />
        <DaySummary planner={planner} day={day} today={today} />
      </div>
      <div className="today-cards">
        {cards
          .filter(({ key }) => isShown(key))
          .map((card) => (
            <div
              className="today-cell"
              key={card.key}
              data-size={card.size}
              ref={fitRows}
            >
              <Card {...context} card={card} />
            </div>
          ))}
      </div>
      <button
        type="button"
        className="add"
        ref={customize}
        onClick={() => setEditing(true)}
      >
        <Icon name="layers" />
        Customize Today
      </button>
      <InstallCard />
      <CountdownEditor />
      {starting && (
        <StartDay day={day} today={today} onClose={() => setStarting(false)} />
      )}
    </>
  );
}
