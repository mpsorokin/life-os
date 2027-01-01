import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  isCompact as isCompactOn,
  newCard,
  todayStore,
  type CardKey,
} from '@/entities/account/index.ts';
import {
  shownCountdown,
  tasksOn,
  usePlanner,
} from '@/entities/planner/index.ts';
import { FocusStrip } from '@/features/focus-timer/index.ts';
import { InstallCard } from '@/features/install-app/index.ts';
import { CountdownEditor } from '@/features/edit-countdown/index.ts';
import { StartDay } from '@/features/start-day/index.ts';
import {
  longDate,
  minuteIn,
  useDayParam,
  useMedia,
  useNow,
  useReveal,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { PageNavigation, Icon } from '@/shared/ui/index.ts';
import { featuredTask } from '../model/cards.ts';
import { isSummaryBeside, tasksInSight, WIDE } from '../model/compact.ts';
import { fitRows } from '../model/fitRows.ts';
import { useDevice } from '../model/useDevice.ts';
import Card from './cards/Card.tsx';
import Customize from './Customize.tsx';
import TodayTop from './TodayTop.tsx';
import './today.css';

// ?customize opens the editor, so the account menu can lead to it from any page.
const EDITING = 'customize';
const FROM_TODAY = 'customize-from-today';
// ?note comes from search. The note is shown even if its card is not on Today.
const NOTE = 'note';

export default function TodayPage() {
  const now = useNow();
  const { today, day, openDay } = useDayParam();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const editing = params.has(EDITING);
  const planner = usePlanner(today);
  const device = useDevice();
  const layout = useStoredValue(todayStore);
  const chosen = layout[device];
  const isCompact = isCompactOn(layout, device);
  const isWide = useMedia(WIDE);
  const cards =
    params.has(NOTE) && !chosen.some(({ key }) => key === 'notes')
      ? [newCard('notes'), ...chosen]
      : chosen;
  useReveal(params.has(NOTE) ? `note-${day}` : null, location.key);
  const customize = useRef<HTMLButtonElement>(null);
  const edited = useRef(editing);
  useEffect(() => {
    if (edited.current && !editing)
      customize.current?.focus({ preventScroll: true });
    edited.current = editing;
  }, [editing]);

  const [timeline, setTimeline] = useState(false);
  const [starting, setStarting] = useState(false);

  const setEditing = (on: boolean) => {
    // Close the editor without leaving two copies of the same day in history.
    if (!on && location.state === FROM_TODAY) {
      void navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    if (on) {
      setTimeline(false);
      next.set(EDITING, '');
    } else next.delete(EDITING);
    void setParams(next, { replace: !on, state: on ? FROM_TODAY : null });
  };
  const context = { planner, day, today, now, onOpen: openDay };

  if (editing)
    return (
      <>
        <FocusStrip planner={planner} />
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
  const shown = cards.filter(({ key }) => isShown(key));
  const line = shown.find((item) => item.key === 'dayline');
  const hasTasks = shown.some((item) => item.key === 'tasks');
  const showGap = !shown.some((item) => item.key === 'free');
  const timeView = timeline && hasTasks;
  const featured =
    isCompact && !timeView
      ? featuredTask(planner, day, today, minuteIn(day, now))
      : undefined;
  const isBeside = !timeView && isCompact && isSummaryBeside(shown, isWide);

  return (
    <>
      {!cards.some(({ key }) => key === 'focus') && (
        <FocusStrip planner={planner} />
      )}
      <PageNavigation>
        <div className="today-crumb">
          <Icon name="sun" />
          <b>Today</b>
          <Icon name="chevron-right" />
          {longDate(day)}
        </div>
      </PageNavigation>
      <TodayTop
        {...context}
        isCompact={isCompact}
        isBeside={isBeside}
        timeView={timeView}
        featured={featured}
        inSight={
          isCompact ? tasksInSight(shown, tasksOn(planner, day), now) : []
        }
        onStart={() => setStarting(true)}
        customize={{ ref: customize, open: () => setEditing(true) }}
      />
      <div className="today-cards" data-compact={isCompact || undefined}>
        {shown
          .filter((card) => !timeline || !hasTasks || card.key !== 'dayline')
          .map((card) => (
            <div
              key={card.key}
              className="today-cell"
              data-size={card.size}
              ref={fitRows}
            >
              <Card
                {...context}
                featuredId={featured?.id}
                showGap={showGap}
                timeline={{
                  active: timeline,
                  show: setTimeline,
                  next: line?.next !== false,
                }}
                card={card}
                isCompact={isCompact}
              />
            </div>
          ))}
      </div>
      <InstallCard />
      <CountdownEditor />
      {starting && (
        <StartDay day={day} today={today} onClose={() => setStarting(false)} />
      )}
    </>
  );
}
