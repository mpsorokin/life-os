import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { offerStore } from '@/app/reviewOffer.ts';
import { notificationStore } from '@/entities/account/index.ts';
import {
  findTask,
  usePlanner,
  type Planner,
} from '@/entities/planner/index.ts';
import { askToMove, editEvent, editTask } from '@/features/edit-task/index.ts';
import { timerStore } from '@/features/focus-timer/index.ts';
import {
  isRecord,
  memoryValue,
  planDay,
  useNow,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import {
  addressOf,
  alertsOf,
  dueAlerts,
  OPEN,
  readOpened,
  wordsOf,
  type Alert,
  type Opened,
} from './alerts.ts';
import { claim, deliveredStore, deviceStatus, showNote } from './device.ts';
import './reminders.css';

const SHOWN = 3;
const FOCUS_MS = 10 * 60_000; // later than that it is no news

// Ids of the reminders on the screen, the newest first
const cards = memoryValue<string[]>([]);
const drop = (ids: string[]) =>
  cards.set(cards.get().filter((id) => !ids.includes(id)));

// To the page if somebody sees it, or else to the system if it is allowed. Without
// that they wait: nothing is marked, and they are shown on return if still of use.
async function deliver(due: Alert[], open: (path: string) => void) {
  const isSeen = document.visibilityState === 'visible';
  if (due.length === 0 || (!isSeen && deviceStatus() !== 'granted')) return;
  const taken = await claim(
    due.map(({ id }) => id),
    Date.now(),
  );
  const fresh = due.filter(({ id }) => taken.includes(id));
  const own = fresh.filter(({ isShown }) => !isShown).map(({ id }) => id);
  if (own.length > 0) cards.set([...own.reverse(), ...cards.get()]);
  if (isSeen) return;
  const settings = notificationStore.get();
  for (const alert of fresh)
    await showNote(
      { ...wordsOf(alert, settings), tag: alert.id, path: addressOf(alert) },
      open,
    ).catch(() => {}); // it is on the page anyway
}

function openForm(planner: Planner, { kind, id }: Opened) {
  const task = kind === 'task' && findTask(planner, id);
  const event = kind === 'event' && planner.events.find((e) => e.id === id);
  if (task) editTask(task);
  if (event) editEvent(event);
}

// Reminds while the planner is open, in front or in the background. A closed one
// needs a server, see docs/PLAN.md, stage 3.
export default function Reminders() {
  const now = useNow();
  const today = planDay(now);
  const planner = usePlanner(today);
  const settings = useStoredValue(notificationStore);
  const answer = useStoredValue(offerStore);
  const shown = useStoredValue(cards);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const asked = params.get(OPEN);

  useEffect(() => {
    const moment = Date.now();
    const known = deliveredStore.get();
    void deliver(
      dueAlerts(
        alertsOf(planner, settings, answer, moment),
        settings,
        (id) => Object.hasOwn(known, id),
        moment,
      ),
      (path) => void navigate(path),
    );
  }, [now, planner, settings, answer, navigate]);

  // The end of a focus session or a break. On the page a message says it already.
  useEffect(() => {
    let last = timerStore.get();
    return timerStore.subscribe(() => {
      const { id, endsAt, rest } = last;
      const moment = Date.now();
      last = timerStore.get();
      const latest = notificationStore.get();
      if (!latest.on || !latest.focus) return;
      if (!id || endsAt === null || moment < endsAt || last.id === id) return;
      const alert: Alert = {
        id: `focus:${id}`,
        kind: 'focus',
        at: endsAt,
        until: endsAt + FOCUS_MS,
        title: rest ? 'The break is over' : 'The focus session is over',
        text: rest ? 'Back to work when you are ready' : 'Time for a break',
        path: '/',
        isShown: true,
      };
      const isKnown = (key: string) => Object.hasOwn(deliveredStore.get(), key);
      void deliver(
        dueAlerts([alert], latest, isKnown, moment),
        (path) => void navigate(path),
      );
    });
  }, [navigate]);

  // A press on a notification, while the planner is open
  useEffect(() => {
    const worker = navigator.serviceWorker as
      | ServiceWorkerContainer
      | undefined;
    const onMessage = ({ data }: MessageEvent<unknown>) => {
      if (
        isRecord(data) &&
        data.type === 'open-path' &&
        typeof data.path === 'string'
      )
        void navigate(data.path);
    };
    worker?.addEventListener('message', onMessage);
    return () => worker?.removeEventListener('message', onMessage);
  }, [navigate]);

  // The entry asked for in the address. It leaves the address once it is open, so
  // a reload does not open it again.
  useEffect(() => {
    if (asked === null) return;
    const opened = readOpened(asked);
    if (opened) openForm(planner, opened);
    setParams(
      (old) => {
        old.delete(OPEN);
        return old;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [asked, planner, setParams]);

  // Only what still holds: a task may have been moved or done since.
  const current = alertsOf(planner, settings, answer, now.getTime());
  const list = shown.flatMap(
    (id) =>
      current.find((alert) => alert.id === id && alert.until > now.getTime()) ??
      [],
  );
  return (
    <section
      className="reminders"
      aria-label="Reminders"
      aria-live="polite"
      hidden={list.length === 0}
    >
      {list.slice(0, SHOWN).map((alert) => {
        const { id, title, text, opens, path } = alert;
        return (
          <article key={id}>
            <Icon name={alert.kind === 'deadlines' ? 'flag' : 'bell'} />
            <p>
              <b className="row-title">{title}</b>
              <span className="row-note">{text}</span>
            </p>
            <div>
              <button
                type="button"
                className="link-button"
                aria-label={`Open: ${title}`}
                onClick={() => {
                  drop([id]);
                  if (opens) openForm(planner, opens);
                  else void navigate(path);
                }}
              >
                Open
              </button>
              {opens?.kind === 'task' && (
                <button
                  type="button"
                  className="link-button"
                  aria-label={`Move: ${title}`}
                  onClick={() => {
                    drop([id]);
                    askToMove({ id: opens.id });
                  }}
                >
                  Move
                </button>
              )}
              <button
                type="button"
                className="link-button"
                aria-label={`Dismiss: ${title}`}
                onClick={() => drop([id])}
              >
                Dismiss
              </button>
            </div>
          </article>
        );
      })}
      {list.length > 1 && (
        <button
          type="button"
          className="reminders-all"
          onClick={() => drop(shown)}
        >
          Dismiss all {list.length}
        </button>
      )}
    </section>
  );
}
