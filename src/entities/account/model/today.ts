// Which cards Today shows, in what order and how wide. A computer and a phone
// have their own lists. Only the settings of the cards live here: hiding a card
// touches none of the entries it shows.
import {
  isBoolean,
  isRecord,
  isSame,
  oneOf,
  storedValue,
  writtenKeys,
} from '@/shared/lib/index.ts';

export type CardSize = 'S' | 'M' | 'L'; // one column, two, the whole width
export type Device = 'desktop' | 'phone';

interface CardInfo {
  name: string;
  about: string; // for the list of cards to add
  sizes: [CardSize, ...CardSize[]]; // the first one is the usual one
}

// The keys are stored on devices and do not change.
const LIST = {
  dayline: {
    name: 'Day line',
    about: 'The day by the hour, tasks can be dragged',
    sizes: ['L'],
  },
  tasks: {
    name: 'Tasks',
    about: 'Tasks of the day, deadlines and the week',
    sizes: ['S', 'M', 'L'],
  },
  habits: {
    name: 'Habits',
    about: 'Habits of the day with their marks',
    sizes: ['S', 'M', 'L'],
  },
  focus: {
    name: 'Focus',
    about: 'A timer for work without distractions',
    sizes: ['S', 'M'],
  },
  gym: {
    name: 'Gym this week',
    about: 'Training days, the goal of the week and the next workout',
    sizes: ['S', 'M'],
  },
  steps: {
    name: 'Next steps',
    about: 'What the tasks of the day open in the roadmaps',
    sizes: ['S', 'M'],
  },
  countdown: {
    name: 'Countdown',
    about: 'Days until an event and how ready you are',
    sizes: ['S', 'M'],
  },
  free: {
    name: 'Free time',
    about: 'Windows without plans and the tasks that fit them',
    sizes: ['S', 'M'],
  },
  next: {
    name: 'Next up',
    about: 'The nearest task or event and how soon it is',
    sizes: ['S', 'M'],
  },
  coming: {
    name: 'Coming up',
    about: 'The plan for the next 3, 7 or 14 days',
    sizes: ['S', 'M', 'L'],
  },
  deadlines: {
    name: 'Upcoming deadlines',
    about: 'What is overdue and what has to be done soon',
    sizes: ['S', 'M', 'L'],
  },
  tomorrow: {
    name: 'Tomorrow',
    about: 'The first three tasks of the next day',
    sizes: ['S', 'M'],
  },
  inbox: {
    name: 'Inbox',
    about: 'Tasks without a day or a week',
    sizes: ['S', 'M'],
  },
  priorities: {
    name: 'Top three',
    about: 'Up to three results that matter most this week',
    sizes: ['S', 'M'],
  },
  notes: {
    name: 'Quick notes',
    about: 'A short note of the day, a part of it can become a task',
    sizes: ['S', 'M', 'L'],
  },
  week: {
    name: 'Weekly progress',
    about: 'How much of the week is done, tasks and habits apart',
    sizes: ['S', 'M'],
  },
  goals: {
    name: 'Active goals',
    about: 'Up to three goals, each with its next step',
    sizes: ['S', 'M', 'L'],
  },
  course: {
    name: 'Python course',
    about: 'Lessons to repeat today and the next one',
    sizes: ['S', 'M', 'L'],
  },
  focusStats: {
    name: 'Focus statistics',
    about: 'Minutes of the day and sessions of the week',
    sizes: ['S', 'M'],
  },
  weight: {
    name: 'Weight trend',
    about: 'The average over 7 days',
    sizes: ['S', 'M'],
  },
  food: {
    name: 'Food',
    about: 'What the journal of food comes to on the day',
    sizes: ['S', 'M'],
  },
  calendar: {
    name: 'Mini calendar',
    about: 'A month to jump to any day',
    sizes: ['S'],
  },
  year: {
    name: 'Year progress',
    about: 'How much of the year has passed',
    sizes: ['S', 'M'],
  },
  activity: {
    name: 'Recent activity',
    about: 'The last changes in the plan',
    sizes: ['S', 'M'],
  },
} satisfies Record<string, CardInfo>;

export type CardKey = keyof typeof LIST;
export const CARDS: Record<CardKey, CardInfo> = LIST;
export const CARD_KEYS = Object.keys(LIST) as CardKey[];

export const PERIODS = [3, 7, 14] as const;
export type Period = (typeof PERIODS)[number];
export const MAX_GOALS = 3;

export interface TodayCard {
  key: CardKey;
  size: CardSize;
  next?: boolean; // the day line names the next task, yes if not set
  days?: Period; // how far to look ahead, a week if not set
  goals?: string[]; // the pinned goals, none: the first ones not finished
}

export type TodayLayout = Record<Device, TodayCard[]> & {
  compact?: Device[]; // where the date and the summary take less room, none if not set
};

export const newCard = (key: CardKey): TodayCard => ({
  key,
  size: CARDS[key].sizes[0],
});

export const USUAL_CARDS: TodayCard[] = (
  ['dayline', 'tasks', 'habits', 'focus', 'gym', 'countdown'] as const
).map(newCard);

// The Tasks switch includes the timeline. Saved standalone day lines stay in place.
export const COMPACT_CARDS: TodayCard[] = (
  ['tasks', 'habits', 'focus', 'gym', 'countdown'] as const
).map(newCard);

// What a new user gets
export const DEFAULT_TODAY: TodayLayout = {
  desktop: COMPACT_CARDS,
  phone: COMPACT_CARDS,
  compact: ['desktop', 'phone'],
};

/* Reading */

const isCardKey = (key: unknown): key is CardKey =>
  typeof key === 'string' && Object.hasOwn(CARDS, key);

const isPeriod = (days: unknown): days is Period => oneOf(...PERIODS)(days);

// A card of another version of the app is passed over.
function readCard(raw: unknown): TodayCard[] {
  if (!isRecord(raw) || !isCardKey(raw.key)) return [];
  const { key, size, next, days, goals } = raw;
  const { sizes } = CARDS[key];
  return [
    {
      key,
      size: sizes.find((known) => known === size) ?? sizes[0],
      ...(isBoolean(next) && { next: next === true }),
      ...(isPeriod(days) && { days }),
      ...(Array.isArray(goals) && {
        goals: goals
          .filter((id): id is string => typeof id === 'string')
          .slice(0, MAX_GOALS),
      }),
    },
  ];
}

const readCards = (raw: unknown, usual: TodayCard[]): TodayCard[] =>
  Array.isArray(raw)
    ? raw
        .flatMap(readCard)
        .filter(
          (card, i, all) => all.findIndex(({ key }) => key === card.key) === i,
        )
    : usual;

// A layout that was stored before the compact look does not name it and keeps the usual
// one. Only where nothing is stored the default stands.
export function readToday(raw: unknown): TodayLayout {
  if (!isRecord(raw)) return DEFAULT_TODAY;
  const { desktop, phone, compact } = raw;
  const isIn = (device: Device) =>
    Array.isArray(compact) && compact.includes(device);
  const usual = (device: Device) =>
    isIn(device) ? COMPACT_CARDS : USUAL_CARDS;
  return layoutOf(
    {
      desktop: readCards(desktop, usual('desktop')),
      phone: readCards(phone, usual('phone')),
    },
    isIn,
  );
}

export const todayStore = storedValue('today', readToday);

// Writes down the look of someone who never changed Today, once. Whoever used the app
// before the compact look became the usual one keeps the look they know. Called before
// anything else is stored at the first start.
export function settleToday(): void {
  let keys: string[];
  try {
    keys = writtenKeys('');
  } catch {
    return; // storage is blocked, so nobody was here before
  }
  if (keys.includes(todayStore.key)) return;
  todayStore.set(keys.length > 0 ? readToday({}) : DEFAULT_TODAY);
}

/* The compact look */

export const DEVICES: Device[] = ['desktop', 'phone'];

export const isCompact = ({ compact }: TodayLayout, device: Device) =>
  compact?.includes(device) ?? false;

// Without a device in it the list is left out, as in what was stored before it.
export function layoutOf(
  { desktop, phone }: Record<Device, TodayCard[]>,
  isIn: (device: Device) => boolean,
): TodayLayout {
  const compact = DEVICES.filter(isIn);
  return { desktop, phone, ...(compact.length > 0 && { compact }) };
}

// The usual cards change their order together with the look. An order of the user's own
// stays as it is.
export function setCompact(
  layout: TodayLayout,
  device: Device,
  on: boolean,
): TodayLayout {
  const [from, to] = on
    ? [USUAL_CARDS, COMPACT_CARDS]
    : [COMPACT_CARDS, USUAL_CARDS];
  const cards = isSame(layout[device], from) ? to : layout[device];
  return layoutOf({ ...layout, [device]: cards }, (other) =>
    other === device ? on : isCompact(layout, other),
  );
}

/* Changes */

// Puts a card in the place that another one has now.
export function moveCardTo(
  cards: TodayCard[],
  key: CardKey,
  to: number,
): TodayCard[] {
  const card = cards.find((other) => other.key === key);
  if (!card || to < 0 || to >= cards.length) return cards;
  const others = cards.filter((other) => other !== card);
  return [...others.slice(0, to), card, ...others.slice(to)];
}

export const patchCard = (
  cards: TodayCard[],
  key: CardKey,
  change: Partial<Omit<TodayCard, 'key'>>,
): TodayCard[] =>
  cards.map((card) => (card.key === key ? { ...card, ...change } : card));

/* Goals on Today */

const pinnedIn = (cards: TodayCard[]) =>
  cards.find(({ key }) => key === 'goals')?.goals ?? [];

export const isGoalPinned = (layout: TodayLayout, id: string) =>
  [layout.desktop, layout.phone].some((cards) => pinnedIn(cards).includes(id));

// Whether there is a place for one more. `open` are the goals that can be shown:
// a completed or deleted one frees its place.
export const canPinGoal = (layout: TodayLayout, open: string[]) =>
  [layout.desktop, layout.phone].every(
    (cards) =>
      pinnedIn(cards).filter((id) => open.includes(id)).length < MAX_GOALS,
  );

// On the computer and on the phone at once. The card is added if it was hidden.
export function pinGoal(
  layout: TodayLayout,
  id: string,
  on: boolean,
  open: string[],
): TodayLayout {
  const change = (cards: TodayCard[]): TodayCard[] => {
    const goals = pinnedIn(cards).filter(
      (other) => other !== id && open.includes(other),
    );
    if (!on) return patchCard(cards, 'goals', { goals });
    const shown = cards.some(({ key }) => key === 'goals')
      ? cards
      : [...cards, newCard('goals')];
    return patchCard(shown, 'goals', {
      goals: [...goals, id].slice(0, MAX_GOALS),
    });
  };
  return {
    ...layout,
    desktop: change(layout.desktop),
    phone: change(layout.phone),
  };
}
