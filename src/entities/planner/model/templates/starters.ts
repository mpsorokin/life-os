// Templates to begin with. They are the user's own from the start: they can be
// changed or deleted, and stay when the example goes. Their ids never change, since
// a plan without templates gets them anew until its first change is stored.
import type { DayTemplate, TemplateItem } from '../types.ts';

type Item = Pick<TemplateItem, 'kind' | 'title' | 'minutes' | 'dir' | 'when'> &
  Partial<TemplateItem>;

const template = (id: string, name: string, items: Item[]): DayTemplate => ({
  id: `starter-${id}`,
  kind: 'day',
  name,
  items: items.map((item, i) => ({ ...item, id: `starter-${id}-${i}` })),
});

const fromStart = (after: number) => ({ kind: 'start' as const, after });
const next = (after = 0) => ({ kind: 'previous' as const, after });
const at = (time: string) => ({ kind: 'clock' as const, time });

export const STARTER_TEMPLATES: DayTemplate[] = [
  template('workday', 'Regular workday', [
    {
      kind: 'task',
      title: 'Breakfast',
      minutes: 30,
      dir: 'life',
      when: fromStart(30),
    },
    {
      kind: 'task',
      title: 'Work',
      minutes: 180,
      dir: 'front',
      when: fromStart(60),
      split: true,
    },
    {
      kind: 'task',
      title: 'Lunch',
      minutes: 60,
      dir: 'life',
      when: fromStart(240),
    },
    {
      kind: 'task',
      title: 'Work after lunch',
      minutes: 270,
      dir: 'front',
      when: next(),
      split: true,
    },
    {
      kind: 'task',
      title: 'Personal project',
      minutes: 60,
      dir: 'life',
      when: fromStart(600),
      optional: true,
    },
  ]),
  template('interview', 'Interview preparation', [
    {
      kind: 'task',
      title: 'Review the notes',
      minutes: 45,
      dir: 'alg',
      when: fromStart(60),
    },
    {
      kind: 'task',
      title: 'Practice: solve problems',
      minutes: 120,
      dir: 'alg',
      when: next(15),
      split: true,
    },
    {
      kind: 'task',
      title: 'Mock interview',
      minutes: 60,
      dir: 'front',
      when: next(60),
    },
  ]),
  template('gym', 'Gym day', [
    {
      kind: 'block',
      title: 'Way to the gym',
      minutes: 30,
      dir: 'gym',
      when: at('18:00'),
    },
    {
      kind: 'task',
      title: 'Workout',
      minutes: 75,
      dir: 'gym',
      when: next(),
    },
    {
      kind: 'block',
      title: 'Way back',
      minutes: 30,
      dir: 'gym',
      when: next(),
    },
  ]),
  template('weekend', 'Productive weekend', [
    {
      kind: 'task',
      title: 'Household chores',
      minutes: 90,
      dir: 'life',
      when: fromStart(60),
    },
    {
      kind: 'task',
      title: 'Personal project',
      minutes: 120,
      dir: 'life',
      when: next(30),
    },
    {
      kind: 'block',
      title: 'Rest',
      minutes: 120,
      dir: 'life',
      when: next(30),
    },
  ]),
  template('light', 'Light day', [
    {
      kind: 'task',
      title: 'The main thing of the day',
      minutes: 60,
      dir: 'life',
      when: fromStart(90),
      main: true,
    },
  ]),
  template('vacation', 'Vacation', [
    {
      kind: 'block',
      title: 'Free time',
      minutes: 180,
      dir: 'life',
      when: fromStart(120),
    },
    {
      kind: 'block',
      title: 'Free evening',
      minutes: 120,
      dir: 'life',
      when: at('19:00'),
      optional: true,
    },
  ]),
];
