import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from './example.ts';
import {
  createInvoice,
  invoiceTotal,
  isOverdue,
  linesFrom,
  nextNumber,
  removeInvoice,
  unbilledAmount,
  unbilledOf,
} from './invoices.ts';
import { boardOf, moveCard, saveProject, stageOf } from './board.ts';
import { removeProject } from './projects.ts';
import {
  daySpan,
  entryMinutes,
  moneyTotal,
  momentOf,
  reportOf,
  runningEntry,
  spanFrom,
  startEntry,
  stopEntry,
} from './time.ts';
import type { Planner, Project, Stage } from './types.ts';

const TODAY = '2026-12-24';
const planner = examplePlanner(TODAY);
const cards = (p: Planner, lane: string | null | undefined, column: string) =>
  boardOf(p, TODAY, lane)
    .find((c) => c.id === column)
    ?.cards.map((task) => task.id);
const ids = (p: Planner, stage: Stage) => cards(p, undefined, stage);
const move = (
  p: Planner,
  id: string,
  column: string,
  before: string | null,
  lane?: string | null,
) => moveCard(p, id, { lane, column, before }, TODAY);

describe('board', () => {
  it('moves a card between columns and to a place in the list', () => {
    const next = move(planner, 'k2', 'doing', 'k1');
    expect(ids(next, 'doing')).toEqual(['k2', 'k1']);
    expect(ids(move(next, 'k2', 'doing', null), 'doing')).toEqual(['k1', 'k2']);
    expect(next.tasks).toHaveLength(planner.tasks.length);
  });

  it('closing a card closes its skill step, and opening opens it', () => {
    const step = (p: Planner) =>
      p.trees
        .flatMap((tree) => tree.skills.flatMap((skill) => skill.steps))
        .find((s) => s.id === 'ts-1')?.done;
    expect(step(planner)).toBe(false);
    const closed = move(planner, 'c', 'done', null);
    expect(step(closed)).toBe(true);
    const opened = move(closed, 'c', 'doing', null);
    expect(step(opened)).toBe(false);
    expect(opened.tasks.filter((t) => t.id === 'c').map(stageOf)).toEqual([
      'doing',
    ]);
  });

  it('dropping a card on itself changes no order', () => {
    expect(ids(move(planner, 'k2', 'todo', 'k2'), 'todo')).toEqual(
      ids(planner, 'todo'),
    );
  });

  it('shows the nearest occurrence of a repeating task', () => {
    const [call] = cards(planner, 'p1', 'todo')?.slice(-1) ?? [];
    expect(call).toBe('r1@2026-12-25');
    const done = move(planner, 'r1@2026-12-25', 'done', null, 'p1');
    expect(cards(done, 'p1', 'done')).toEqual(['r1@2026-12-25']);
    expect(cards(done, 'p1', 'todo')).toEqual(['k2', 'r1@2027-01-01']);
  });

  it('puts a card below an occurrence that is not stored', () => {
    const next = move(planner, 'k2', 'todo', null, 'p1');
    expect(cards(next, 'p1', 'todo')).toEqual(['r1@2026-12-25', 'k2']);
  });
});

describe('own columns', () => {
  const [p1] = planner.projects;
  if (!p1) throw new Error('no project');
  const withColumns = (p: Planner, columns: Project['columns']) =>
    saveProject(p, { ...p1, columns });
  const own = withColumns(planner, [
    { id: 'todo', name: 'Очередь', stage: 'todo' },
    { id: 'doing', name: 'Делаю', stage: 'doing' },
    { id: 'review', name: 'На проверке', stage: 'doing' },
    { id: 'done', name: 'Сдано', stage: 'done' },
  ]);

  it('a card keeps its column and has a stage on the common board', () => {
    const next = move(own, 'k2', 'review', null, 'p1');
    expect(cards(next, 'p1', 'review')).toEqual(['k2']);
    expect(ids(next, 'doing')).toEqual(['k1', 'k2']);
    // Another stage on the common board moves it out of its column.
    const back = move(next, 'k2', 'todo', null);
    expect(cards(back, 'p1', 'review')).toEqual([]);
    expect(cards(back, 'p1', 'todo')).toContain('k2');
  });

  it('cards of a removed column stay on the board', () => {
    const next = withColumns(
      move(own, 'k2', 'review', null, 'p1'),
      own.projects[0]?.columns?.filter((c) => c.id !== 'review'),
    );
    expect(cards(next, 'p1', 'doing')).toEqual(['k1', 'k2']);
  });

  it('a column that changes its stage takes its cards along', () => {
    const next = withColumns(
      own,
      own.projects[0]?.columns?.map((c) =>
        c.id === 'todo' ? { ...c, stage: 'doing' } : c,
      ),
    );
    expect(cards(next, 'p1', 'todo')).toContain('k2');
    expect(ids(next, 'doing')).toContain('k2');
  });

  it('a card dropped into another lane changes its project', () => {
    const next = move(own, 'n', 'review', null, 'p1');
    expect(next.tasks.find((t) => t.id === 'n')?.project).toBe('p1');
    expect(cards(next, 'p1', 'review')).toEqual(['n']);
    const out = move(next, 'n', 'todo', null, null);
    expect(out.tasks.find((t) => t.id === 'n')?.project).toBeUndefined();
    expect(cards(out, null, 'todo')).toContain('n');
  });
});

describe('time', () => {
  const at = momentOf(TODAY, '23:30');
  const entry = { id: 'x', project: 'p1', note: '' };

  it('runs one entry at a time and keeps the local day', () => {
    const one = startEntry(planner, entry, at);
    expect(runningEntry(one)?.date).toBe(TODAY);
    const two = startEntry(one, { ...entry, id: 'y' }, at + 90 * 60_000);
    expect(two.time.filter((e) => e.end === null).map((e) => e.id)).toEqual([
      'y',
    ]);
    expect(two.time.find((e) => e.id === 'x')?.end).toBe(at + 90 * 60_000);
    expect(runningEntry(stopEntry(two, at + 1e8))).toBeUndefined();
  });

  it('an end before the start is the next day', () => {
    const night = spanFrom(TODAY, '23:30', '00:15');
    expect(entryMinutes({ ...entry, ...night, date: TODAY })).toBe(45);
  });

  it('splits a night entry between two days', () => {
    const night = { ...entry, ...spanFrom(TODAY, '23:30', '00:15') };
    const all = { ...night, date: TODAY };
    expect(daySpan(all, TODAY, 0)).toEqual({ start: 1410, end: 1440 });
    expect(daySpan(all, '2026-12-25', 0)).toEqual({ start: 0, end: 15 });
    expect(daySpan(all, '2026-12-23', 0)).toBeNull();
    expect(daySpan(all, '2026-12-26', 0)).toBeNull();
    // A running entry lasts until now.
    expect(
      daySpan({ ...all, end: null }, TODAY, all.start + 10 * 60_000),
    ).toEqual({ start: 1410, end: 1420 });
  });

  it('reports time and money by project', () => {
    const report = reportOf(planner, planner.time);
    expect(report.map((r) => [r.project, r.minutes, r.amount])).toEqual([
      ['p1', 780, 26_000_00],
      ['p2', 90, null],
    ]);
  });

  it('does not add up different currencies', () => {
    const text = moneyTotal([
      { amount: 100_00, currency: 'RUB' },
      { amount: 50_50, currency: 'EUR' },
      { amount: 1_00, currency: 'RUB' },
      { amount: null, currency: 'USD' },
    ]).replace(/\s/g, ' ');
    expect(text).toBe('101 ₽ + 50,50 €');
  });
});

describe('invoices', () => {
  it('takes unbilled time once and gives it back when removed', () => {
    const amount = unbilledAmount(planner, 'p1');
    const next = createInvoice(planner, 'new', TODAY, 'p1');
    const invoice = next.invoices.at(-1);
    if (!invoice) throw new Error('no invoice');
    // 135 + 105 minutes of the menu page are one line
    expect(invoice.lines.map((l) => [l.title, l.quantity])).toEqual([
      ['Страница меню', 4],
      ['Созвон и правки', 1.5],
    ]);
    expect(amount).toBe(11_000_00);
    expect(invoiceTotal(invoice)).toBe(amount);
    expect(invoice.to).toBe('Кофейня «Утро»');
    expect(invoice.due).toBe('2027-01-07');
    expect(unbilledOf(next, 'p1')).toEqual([]);
    expect(unbilledAmount(removeInvoice(next, 'new'), 'p1')).toBe(amount);
  });

  it('does not bill a running entry', () => {
    const running = startEntry(
      planner,
      { id: 'x', project: 'p1', note: '' },
      0,
    );
    expect(unbilledOf(running, 'p1')).toEqual(unbilledOf(planner, 'p1'));
  });

  it('the total is the sum of what is printed', () => {
    const start = momentOf(TODAY, '10:00');
    const time = [100, 100, 100].map((minutes, i) => ({
      id: `${i}`,
      project: 'p1',
      note: `${i}`,
      date: TODAY,
      start,
      end: start + minutes * 60_000,
    }));
    const lines = linesFrom(time, 'x', 33_33);
    expect(lines.map((l) => l.quantity)).toEqual([1.67, 1.67, 1.67]);
    expect(invoiceTotal({ lines })).toBe(3 * Math.round(1.67 * 33_33));
  });

  it('numbers go on and start again in a new year', () => {
    const [first] = planner.invoices;
    if (!first) throw new Error('no invoice');
    const after = (number: string, today = TODAY) =>
      nextNumber({ ...planner, invoices: [{ ...first, number }] }, today);
    expect(after('2026-009')).toBe('2026-010');
    expect(after('2026-009', '2027-01-02')).toBe('2027-001');
    expect(after('СЧ-99')).toBe('СЧ-100');
    expect(after('без номера')).toBe('2026-001');
    expect(isOverdue({ ...first, paid: false, due: '2026-12-23' }, TODAY)).toBe(
      true,
    );
    expect(isOverdue({ ...first, paid: false, due: TODAY }, TODAY)).toBe(false);
  });
});

it('a removed project leaves tasks and time without it', () => {
  const next = removeProject(planner, 'p1');
  expect(next.time).toHaveLength(planner.time.length);
  expect(next.time.some((e) => e.project === 'p1')).toBe(false);
  expect(next.tasks.some((t) => t.project === 'p1')).toBe(false);
});

it('a clean start drops the example work but keeps own entries', () => {
  const own = startEntry(planner, { id: 'own-1', project: 'p1', note: 'x' }, 0);
  const clean = cleanStart(own, TODAY);
  expect(clean.projects).toEqual([]);
  expect(clean.invoices).toEqual([]);
  expect(clean.time.map((e) => [e.id, e.project])).toEqual([['own-1', null]]);
});
