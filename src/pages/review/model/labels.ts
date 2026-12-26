// The numbers and the choices of a review in words
import {
  lengthLabel,
  type ReviewOutcome,
  type ReviewStep,
  type ReviewTarget,
  type WeekResult,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';

export const STEPS: [ReviewStep, string][] = [
  ['results', 'Results'],
  ['sort', 'Sort out'],
  ['next', 'Next week'],
  ['finish', 'Finish'],
];

export const TARGETS: Record<ReviewTarget, string> = {
  next: 'Next week',
  day: 'Choose day',
  inbox: 'Inbox',
  someday: 'Remove from plan (to Someday)',
  done: 'Done',
  skip: 'Skip this repeat',
  leave: 'Leave as is',
};

/* Two weeks side by side */

export interface Metric {
  name: string;
  now: string;
  then: string;
  change: string;
}

const NONE = '–';

// The difference is taken before rounding.
function changeOf(difference: number, label: (size: number) => string) {
  const size = label(Math.abs(difference));
  if (size === label(0)) return 'same';
  return `${difference > 0 ? '+' : '−'}${size}`;
}

const rounded = (share: number, digits: number) =>
  Number((share * 100).toFixed(digits));

// 100% only when nothing is left
function percent(share: number, digits: number): string {
  const most = share < 1 ? 100 - 10 ** -digits : 100;
  return `${Math.min(rounded(share, digits), most)}%`;
}

interface Part {
  done: number;
  total: number;
}

function shares(
  name: string,
  now: Part,
  then: Part,
  digits: number,
  none: string,
): Metric {
  const label = ({ done, total }: Part) =>
    total > 0 ? percent(done / total, digits) : none;
  return {
    name,
    now: label(now),
    then: label(then),
    change:
      now.total > 0 && then.total > 0
        ? changeOf(
            now.done / now.total - then.done / then.total,
            (size) => `${rounded(size, digits)} pp`,
          )
        : NONE,
  };
}

const outOf = ({ done, total }: Part) => `${done} of ${total}`;

const NOTHING: Part = { done: 0, total: 0 };

const weekly = (now: Part, then: Part): Metric => ({
  name: 'Habits of any days',
  now: now.total > 0 ? outOf(now) : 'None',
  then: then.total > 0 ? outOf(then) : 'None',
  change:
    now.total > 0 && then.total > 0
      ? changeOf(now.done - then.done, String)
      : NONE,
});

export function compareWeeks(now: WeekResult, then: WeekResult): Metric[] {
  const tasks = (part: Part) => (part.total > 0 ? outOf(part) : 'No plan');
  const steps = (count: number | null) =>
    count === null ? 'Not known' : String(count);
  return [
    {
      name: 'Tasks done',
      now: tasks(now.tasks),
      then: tasks(then.tasks),
      change:
        now.tasks.total > 0 && then.tasks.total > 0
          ? changeOf(now.tasks.done - then.tasks.done, String)
          : NONE,
    },
    shares('Share of the plan', now.tasks, then.tasks, 1, 'No plan'),
    {
      name: 'Focus',
      now: lengthLabel(now.focus),
      then: lengthLabel(then.focus),
      change: changeOf(now.focus - then.focus, lengthLabel),
    },
    shares('Habits', now.habits, then.habits, 0, 'None'),
    ...(now.weekly?.total || then.weekly?.total
      ? [weekly(now.weekly ?? NOTHING, then.weekly ?? NOTHING)]
      : []),
    {
      name: 'Days with a workout',
      now: outOf(now.workouts),
      then: outOf(then.workouts),
      change: changeOf(now.workouts.done - then.workouts.done, String),
    },
    {
      name: 'Goal steps',
      now: steps(now.steps),
      then: steps(then.steps),
      change:
        now.steps === null || then.steps === null
          ? NONE
          : changeOf(now.steps - then.steps, String),
    },
  ];
}

/* What the review does */

// “Move 4 tasks, send 2 to the inbox, complete 1, pin 3 results.”
export function outcomeLabel(outcome: ReviewOutcome): string {
  const parts: [list: keyof ReviewOutcome, label: (n: number) => string][] = [
    ['moved', (n) => `move ${counted(n, 'task')}`],
    ['inbox', (n) => `send ${n} to the inbox`],
    ['someday', (n) => `put ${n} off to Someday`],
    ['done', (n) => `complete ${n}`],
    ['skipped', (n) => `skip ${counted(n, 'repeat')}`],
    ['added', (n) => `add ${counted(n, 'new task')}`],
    ['milestones', (n) => `move ${counted(n, 'milestone')}`],
    ['pinned', (n) => `pin ${counted(n, 'result')}`],
    ['left', (n) => `leave ${n} as is`],
  ];
  const text = parts
    .flatMap(([list, label]) =>
      outcome[list].length > 0 ? label(outcome[list].length) : [],
    )
    .join(', ');
  return text
    ? `${text.charAt(0).toUpperCase()}${text.slice(1)}.`
    : 'Nothing changes in the plan.';
}
