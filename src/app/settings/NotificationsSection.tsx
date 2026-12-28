import { useState } from 'react';
import {
  askPermission,
  showNote,
  useDeviceStatus,
  type DeviceStatus,
} from '@/app/reminders/device.ts';
import {
  BEFORE,
  DUE_BEFORE,
  type NotificationSettings,
  type ReminderKind,
} from '@/entities/account/index.ts';
import { lengthLabel } from '@/entities/planner/index.ts';
import { DAY } from '@/shared/lib/index.ts';
import { Icon, Segment } from '@/shared/ui/index.ts';
import Check from './Check.tsx';
import type { SectionProps } from './draft.ts';
import { MinutesSelect, TimeField } from './Fields.tsx';

const KINDS: [ReminderKind, string][] = [
  ['events', 'Events and reminders'],
  ['tasks', 'Tasks with an hour'],
  ['deadlines', 'Deadlines'],
  ['habits', 'Habits with a time'],
  ['focus', 'The end of a focus session and of a break'],
  ['review', 'Weekly review'],
];
const MODES = [
  ['later', 'Remind after them'],
  ['skip', 'Skip'],
] as const;

const STATUS: Record<DeviceStatus, string> = {
  granted: 'Allowed on this device.',
  denied:
    'Blocked on this device. Reminders still show inside the planner. To allow them, open the settings of this site in the browser, or of the app in the system, and come back here.',
  default:
    'Not allowed on this device yet. Reminders show inside the planner only.',
  install:
    'An iPhone or iPad shows them only for an installed app: Share, then “Add to Home Screen”. Reminders still show inside the planner.',
  unsupported:
    'This browser cannot show them. Reminders still show inside the planner.',
};

const beforeName = (minutes: number) =>
  minutes === 0
    ? 'At the start'
    : `${minutes === DAY ? 'A day' : lengthLabel(minutes)} before`;

// The permission belongs to the browser, so it changes at once and not with Save.
function ThisDevice() {
  const status = useDeviceStatus();
  const [result, setResult] = useState('');
  const test = async () => {
    try {
      await showNote(
        {
          title: 'Planner',
          text: 'A test notification. This is how reminders will look.',
          tag: 'test',
          path: '/',
        },
        () => {},
      );
      setResult(
        'Handed over to the system. If nothing has appeared, look at its notification settings and the do not disturb mode.',
      );
    } catch {
      setResult('The system did not take it. Reload the page and try again.');
    }
  };
  return (
    <section className="settings-device" aria-label="This device">
      <h4>Notifications of the system</h4>
      <p className="muted">{STATUS[status]}</p>
      {status === 'default' && (
        <button
          type="button"
          className="btn soft"
          onClick={() => void askPermission()}
        >
          Allow on this device
        </button>
      )}
      {status === 'granted' && (
        <button type="button" className="add" onClick={() => void test()}>
          <Icon name="bell" />
          Send a test notification
        </button>
      )}
      <p className="muted" role="status">
        {result}
      </p>
    </section>
  );
}

export default function NotificationsSection({ draft, patch }: SectionProps) {
  const { notifications } = draft;
  const change = (part: Partial<NotificationSettings>) =>
    patch({ notifications: { ...notifications, ...part } });
  return (
    <>
      <Check checked={notifications.on} onChange={(on) => change({ on })}>
        Remind me of the plan
      </Check>
      <p className="muted">
        Works while the planner is open, in front or in the background. A closed
        planner stays silent: that needs an account and a server, which are not
        there yet.
      </p>
      <ThisDevice />
      {notifications.on && (
        <>
          <fieldset className="settings-checks">
            <legend>What to remind of</legend>
            {KINDS.map(([kind, label]) => (
              <Check
                key={kind}
                checked={notifications[kind]}
                onChange={(checked) => change({ [kind]: checked })}
              >
                {label}
              </Check>
            ))}
          </fieldset>
          <p className="muted">
            The time of a habit is set in its form. A reminder from the calendar
            comes at its own minute.
          </p>
          <div className="form-pair">
            <MinutesSelect
              label="Events and tasks"
              value={notifications.before}
              options={BEFORE}
              name={beforeName}
              onChange={(before) => change({ before })}
            />
            <MinutesSelect
              label="Deadlines with an hour"
              value={notifications.dueBefore}
              options={DUE_BEFORE}
              name={beforeName}
              onChange={(dueBefore) => change({ dueBefore })}
            />
            <TimeField
              label="Deadlines without an hour, at"
              value={notifications.dueAt}
              onChange={(dueAt) => change({ dueAt })}
            />
          </div>
          <Check
            checked={notifications.quiet}
            onChange={(quiet) => change({ quiet })}
          >
            Quiet hours
          </Check>
          {notifications.quiet && (
            <>
              <div className="form-pair">
                <TimeField
                  label="Quiet from"
                  value={notifications.quietFrom}
                  onChange={(quietFrom) => change({ quietFrom })}
                />
                <TimeField
                  label="Quiet to"
                  value={notifications.quietTo}
                  onChange={(quietTo) => change({ quietTo })}
                />
              </div>
              <fieldset>
                <legend>What falls into them</legend>
                <Segment
                  options={MODES}
                  value={notifications.quietMode}
                  onChange={(quietMode) => change({ quietMode })}
                />
              </fieldset>
              <p className="muted">
                An end that is not later than the start is on the next day. What
                is too late by then, such as a meeting that has begun, is
                skipped anyway.
              </p>
            </>
          )}
          <Check
            checked={notifications.hideText}
            onChange={(hideText) => change({ hideText })}
          >
            Hide what it is about in notifications of the system
          </Check>
        </>
      )}
    </>
  );
}
