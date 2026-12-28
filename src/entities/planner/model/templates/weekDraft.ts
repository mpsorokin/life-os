// A week by a template: each day by its own one, and tasks for the week without a day
import { addDays } from '@/shared/lib/index.ts';
import { saveTask } from '../planner.ts';
import type { FreeRules } from '../tasks/freeTime.ts';
import type { DayTemplate, Planner, WeekTemplate } from '../types.ts';
import {
  applyDay,
  draftDay,
  editsOf,
  type DayDraft,
  type DayPlan,
  type ItemEdit,
} from './dayDraft.ts';
import { findDayTemplate } from './templates.ts';

// Where a day starts and ends unless it was started before
export type HoursOf = (day: string) => { start: number; until: number };

export interface WeekDay {
  day: string;
  template: DayTemplate;
  plan: DayPlan;
  draft: DayDraft;
  other: boolean; // the day was started with another template
}

export interface WeekDraft {
  monday: string;
  days: WeekDay[];
  results: { id: string; title: string; there: boolean }[];
}

const planOf = (
  planner: Planner,
  day: string,
  template: string,
  hours: HoursOf,
  edits: Record<string, ItemEdit> | undefined,
): DayPlan => {
  const last = planner.dayStarts[day];
  const { start, until } = last?.template === template ? last : hours(day);
  return { day, start, until, edits: edits ?? editsOf(planner, day, template) };
};

// Days that have passed are not planned.
export function draftWeek(
  planner: Planner,
  week: WeekTemplate,
  monday: string,
  today: string,
  hours: HoursOf,
  rules: FreeRules,
  now: number,
  edits: Record<string, Record<string, ItemEdit>> = {}, // by day, for this week only
): WeekDraft {
  const made = new Set(
    planner.tasks.flatMap(({ origin }) =>
      origin?.template === week.id && origin.day === monday
        ? [origin.item]
        : [],
    ),
  );
  return {
    monday,
    days: week.days.flatMap((id, i) => {
      const day = addDays(monday, i);
      const template = findDayTemplate(planner, id);
      if (!template || day < today) return [];
      const plan = planOf(planner, day, template.id, hours, edits[day]);
      const last = planner.dayStarts[day];
      return [
        {
          ...{ day, template, plan },
          draft: draftDay(planner, template, plan, rules, now),
          other: last !== undefined && last.template !== template.id,
        },
      ];
    }),
    results: week.results.map((result) => ({
      ...result,
      there: made.has(result.id),
    })),
  };
}

// Only the chosen days and results. A result that is there is not made again.
export function applyWeek(
  planner: Planner,
  week: WeekTemplate,
  { monday, days, results }: WeekDraft,
  chosen: { days: string[]; results: string[] },
  rules: FreeRules,
  now: number,
  made: { newId: () => string; created: string },
): Planner {
  const planned = days
    .filter(({ day }) => chosen.days.includes(day))
    .reduce(
      (p, { template, plan }) => applyDay(p, template, plan, rules, now, made),
      planner,
    );
  return results
    .filter(({ id, there }) => !there && chosen.results.includes(id))
    .reduce(
      (p, { id, title }) =>
        saveTask(p, {
          id: made.newId(),
          title,
          date: null,
          time: null,
          dir: 'life',
          done: false,
          week: monday,
          created: made.created,
          origin: {
            ...{ template: week.id, item: id, day: monday },
            ...{ at: null, minutes: 0 },
          },
        }),
      planned,
    );
}
