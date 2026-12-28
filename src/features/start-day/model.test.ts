import { expect, it } from 'vitest';
import type { DayDraft, DraftRow } from '@/entities/planner/index.ts';
import { lostOf } from './model.ts';

const row = (
  state: DraftRow['state'],
  missing: number,
  rest: DraftRow['rest'] = null,
  optional = false,
) => ({ state, missing, rest, item: { optional } }) as DraftRow;
const draft = (...rows: DraftRow[]) => ({ rows }) as DayDraft;

it('counts what the day loses, each once', () => {
  expect(lostOf(draft(row('placed', 0), row('off', 0, null, true)))).toBe('');
  expect(
    lostOf(
      draft(
        row('placed', 30),
        row('off', 0),
        row('placed', 45, 'week'),
        row('placed', 20, 'list'),
      ),
    ),
  ).toBe('2 left out, 1 to the week, 1 without an hour');
});
