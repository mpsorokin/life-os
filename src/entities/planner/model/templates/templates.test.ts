import { describe, expect, it } from 'vitest';
import { momentAt, toMinutes } from '@/shared/lib/index.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { lostLinks, plannerError } from '../data/check.ts';
import { saveTask, tasksOfWeek, tasksOn } from '../planner.ts';
import { endRepeat, repeatTask } from '../tasks/repeats.ts';
import type {
  DayTemplate,
  Planner,
  Task,
  TemplateItem,
  WeekTemplate,
} from '../types.ts';
import { STARTER_TEMPLATES } from './starters.ts';
import {
  archiveTemplate,
  copyTemplate,
  findDayTemplate,
  itemsFrom,
  partsOfDay,
  removeTemplate,
  saveTemplate,
  templateMinutes,
  templateProblems,
  whenOfItem,
} from './templates.ts';
import { applyWeek, draftWeek } from './weekDraft.ts';

const TODAY = '2026-12-24'; // Thursday
const MONDAY = '2026-12-21';
const example = examplePlanner(TODAY);
const empty: Planner = { ...cleanStart(example, TODAY), habits: [], trees: [] };
const [workday, , gym] = STARTER_TEMPLATES;
if (!workday || !gym) throw new Error('The starters have changed');

let count = 0;
const newId = () => `made-${++count}`;
const item = (extra: Partial<TemplateItem>): TemplateItem => ({
  ...{ id: newId(), kind: 'task', title: 'Item', minutes: 60, dir: 'life' },
  when: { kind: 'free' },
  ...extra,
});
const at = (time: string) => ({ kind: 'clock' as const, time });

describe('the first templates', () => {
  it('have no contradictions and pass the check of a file', () => {
    for (const template of STARTER_TEMPLATES)
      expect(templateProblems(empty, template).size, template.name).toBe(0);
    expect(plannerError(empty)).toBeNull();
    expect(templateMinutes(workday)).toBe(600);
  });
  it('stay when the example goes, without links to it', () => {
    const own: DayTemplate = {
      ...{ id: 'own', kind: 'day', name: 'Own' },
      items: [item({ project: 'p1' }), item({ repeat: 'r1' })],
    };
    const clean = cleanStart(saveTemplate(example, own), TODAY);
    expect(clean.templates).toHaveLength(STARTER_TEMPLATES.length + 1);
    expect(findDayTemplate(clean, 'own')?.items).toHaveLength(1);
    expect(lostLinks(clean)).toBe(0);
  });
});

describe('the library', () => {
  it('copies a template with ids of its own', () => {
    const next = copyTemplate(empty, workday.id, newId);
    const copy = next.templates.at(-1) as DayTemplate;
    expect(copy.name).toBe('Regular workday (copy)');
    const ids = new Set(workday.items.map(({ id }) => id));
    expect(copy.items.some(({ id }) => ids.has(id))).toBe(false);
    expect(copy.items.map(({ title }) => title)).toEqual(
      workday.items.map(({ title }) => title),
    );
  });
  it('archives, brings back and deletes', () => {
    const put = archiveTemplate(empty, workday.id, true);
    expect(findDayTemplate(put, workday.id)?.archived).toBe(true);
    expect(archiveTemplate(put, workday.id, false)).toEqual(empty);
    const week: WeekTemplate = {
      ...{ id: 'w', kind: 'week', name: 'Week', results: [] },
      days: [workday.id, gym.id, null, null, null, null, null],
    };
    const next = removeTemplate(saveTemplate(empty, week), workday.id);
    expect(next.templates.at(-1)).toMatchObject({
      days: [null, gym.id, null, null, null, null, null],
    });
  });
  it('says when an item takes place', () => {
    const label = (when: TemplateItem['when']) => whenOfItem(item({ when }));
    expect(label(at('09:00'))).toBe('09:00');
    expect(label({ kind: 'start', after: 60 })).toBe('1 h after the start');
    expect(label({ kind: 'start', after: 0 })).toBe('at the start');
    expect(label({ kind: 'previous', after: 0 })).toBe(
      'right after the previous one',
    );
  });
});

it('finds contradictions of a template', () => {
  const texts = (...items: TemplateItem[]) =>
    [...templateProblems(empty, { items }).values()].flat();
  expect(texts(item({ from: '14:00', to: '13:00' }))).toHaveLength(1);
  expect(texts(item({ from: '14:00', to: '14:30' }))[0]).toContain(
    'only 30 min',
  );
  expect(texts(item({ from: '14:00', to: '14:30', split: true }))).toEqual([]);
  expect(texts(item({ when: at('09:00'), from: '10:00' }))[0]).toContain(
    'outside',
  );
  expect(
    texts(
      item({ title: 'One', when: at('09:00') }),
      item({ when: at('09:30') }),
    ),
  ).toEqual(['Overlaps with “One” by 30 min.']);
  expect(texts(item({ repeat: 'gone' }))[0]).toContain('gone');
  expect(texts(item({ minutes: 1500 }))[0]).toContain('25 h');
  // From 22:00 until 1:00 is not backwards.
  expect(texts(item({ from: '22:00', to: '01:00' }))).toEqual([]);
});

describe('a day as a template', () => {
  const task: Task = {
    ...{ id: 'x', title: 'Report', date: TODAY, time: '10:00', minutes: 90 },
    ...{ dir: 'front', done: true, doing: true, project: 'p1', main: true },
    ...{ created: TODAY, due: { date: TODAY, time: null } },
  };
  const planner = saveTask(empty, task);

  it('takes the plan and not what became of it', () => {
    const parts = partsOfDay(planner, TODAY).map((part) => ({
      ...part,
      follow: false,
    }));
    const [clock] = itemsFrom(parts, null, newId);
    expect(clock).toEqual({
      ...{ id: clock?.id, kind: 'task', title: 'Report', minutes: 90 },
      ...{ dir: 'front', project: 'p1', main: true, when: at('10:00') },
    });
    const [relative] = itemsFrom(parts, toMinutes('09:00'), newId);
    expect(relative?.when).toEqual({ kind: 'start', after: 60 });
  });

  it('offers to follow a series', () => {
    const series = repeatTask(
      empty,
      { ...task, id: 'y', done: false, doing: undefined, main: undefined },
      { unit: 'day', every: 1 },
      null,
      'series',
    );
    const [part] = partsOfDay(series, TODAY);
    if (!part) throw new Error('No part');
    expect(part.repeat).toBe('series');
    const [linked] = itemsFrom([{ ...part, follow: true }], null, newId);
    const [copied] = itemsFrom([{ ...part, follow: false }], null, newId);
    expect(linked?.repeat).toBe('series');
    expect(copied?.repeat).toBeUndefined();
    // Later the series may end: the template says so.
    const ended = endRepeat(series, `series@${TODAY}`);
    expect(
      templateProblems(ended, { items: linked ? [linked] : [] }).size,
    ).toBe(1);
  });
});

describe('a week by a template', () => {
  const RULES = { buffer: 0, step: 15, shortest: 15 };
  const week: WeekTemplate = {
    ...{ id: 'w', kind: 'week', name: 'Week' },
    days: [workday.id, null, null, workday.id, gym.id, null, null],
    results: [{ id: 'r', title: 'Finish the report' }],
  };
  const start = saveTemplate(empty, week);
  const hours = () => ({ start: 8 * 60, until: 22 * 60 });
  const now = momentAt(TODAY, 7 * 60);
  const made = { newId, created: TODAY };
  const draft = (planner: Planner) =>
    draftWeek(planner, week, MONDAY, TODAY, hours, RULES, now);
  const all = { days: [TODAY, '2026-12-25'], results: ['r'] };

  it('plans the days that are left and nothing on the weekend', () => {
    const result = draft(start);
    expect(result.days.map(({ day }) => day)).toEqual(all.days);
    const next = applyWeek(start, week, result, all, RULES, now, made);
    expect(tasksOn(next, MONDAY)).toEqual([]);
    expect(tasksOn(next, TODAY).length).toBeGreaterThan(4);
    expect(next.events.every(({ date }) => date === '2026-12-25')).toBe(true);
    for (const day of ['2026-12-26', '2026-12-27'])
      expect(tasksOn(next, day)).toEqual([]);
    expect(tasksOfWeek(next, TODAY)).toMatchObject([
      { title: 'Finish the report', date: null, week: MONDAY },
    ]);
    expect(plannerError(next)).toBeNull();
  });

  it('makes no second copy and takes only what is chosen', () => {
    const once = applyWeek(start, week, draft(start), all, RULES, now, made);
    const twice = applyWeek(once, week, draft(once), all, RULES, now, made);
    expect(twice.tasks).toEqual(once.tasks);
    expect(twice.events).toEqual(once.events);
    const part = { days: ['2026-12-25'], results: [] };
    const next = applyWeek(start, week, draft(start), part, RULES, now, made);
    expect(next.tasks).toHaveLength(1);
    expect(next.events).toHaveLength(2);
  });
});
