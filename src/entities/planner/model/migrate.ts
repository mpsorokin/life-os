// Validates stored data and converts older shapes to the current one.
import { EXAMPLE_TREES } from './exampleTrees.ts';
import { examplePlanner } from './example.ts';
import { withCurrentTexts } from './legacyTexts.ts';
import { CURRENCY_IDS, DEFAULT_CURRENCY } from './projects.ts';
import type {
  Countdown,
  Currency,
  InvoiceLine,
  Planner,
  Task,
} from './types.ts';

const isRecord = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw);

const hasShape = (raw: unknown, lists: string[], records: string[]) =>
  isRecord(raw) &&
  lists.every((key) => Array.isArray(raw[key])) &&
  records.every((key) => isRecord(raw[key]));

// Before 0.2 skills were built into the app and only step marks were stored.
interface PlannerV1 extends Omit<Planner, 'trees' | 'tasks'> {
  steps: Record<string, boolean[]>;
  tasks: (Omit<Task, 'step'> & { step?: { skill: string; index: number } })[];
}

function fromV1({ steps, tasks, ...rest }: PlannerV1): Planner {
  return {
    ...rest,
    tasks: tasks.map(({ step, ...task }) =>
      step
        ? {
            ...task,
            step: { skill: step.skill, step: `${step.skill}-${step.index}` },
          }
        : task,
    ),
    trees: EXAMPLE_TREES.map((tree) => ({
      ...tree,
      skills: tree.skills.map((skill) => ({
        ...skill,
        steps: skill.steps.map((step, i) => ({
          ...step,
          done: steps[skill.id]?.[i] ?? false,
        })),
      })),
    })),
  };
}

const listOf = <T>(list: T[] | undefined): T[] =>
  Array.isArray(list) ? list : [];

const recordOf = <T>(record: Record<string, T> | undefined) =>
  isRecord(record) ? record : {};

// Until 0.13 there was one date, that of the interview. Its countdown always gets
// the same id: old data is converted anew until the first change is stored.
function countdownsOf(planner: Planner, interview: unknown): Countdown[] {
  const countdowns = listOf(planner.countdowns);
  const id = planner.example ? 'c1' : 'interview';
  if (typeof interview !== 'string' || countdowns.some((c) => c.id === id))
    return countdowns;
  return [
    ...countdowns,
    {
      id,
      title: 'Technical interview',
      date: interview,
      time: null,
      days: [1, 2, 3, 4, 5, 6, 7],
    },
  ];
}

// Older data lacks goals and focus sessions (added in 0.4),
// projects, tracked time and invoices (added in 0.5), repeats (added in 0.6),
// countdowns, priorities and notes (added in 0.13).
const withNewParts = ({
  interview,
  ...planner
}: Planner & { interview?: unknown }): Planner => ({
  ...planner,
  countdowns: countdownsOf(planner, interview),
  priorities: recordOf(planner.priorities),
  notes: recordOf(planner.notes),
  repeats: listOf(planner.repeats),
  goals: listOf(planner.goals),
  focus: listOf(planner.focus),
  projects: listOf(planner.projects),
  time: listOf(planner.time),
  invoices: listOf(planner.invoices),
});

const isCurrency = (currency: Currency) => CURRENCY_IDS.includes(currency);

const unitOf = (unit: string): InvoiceLine['unit'] => {
  if (unit === 'h' || unit === 'pcs') return unit;
  return unit.length === 1 ? 'h' : 'pcs'; // short names in another language
};

// Until 0.8 there was one more currency, and until 0.7 other names of the units.
// The user's own amounts keep their numbers, the example gets its current ones.
function withCurrentMoney(planner: Planner): Planner {
  const example = examplePlanner('2026-12-24');
  return {
    ...planner,
    projects: planner.projects.map((project) => {
      if (isCurrency(project.currency)) return project;
      const same = example.projects.find(({ id }) => id === project.id);
      const rate = same ? same.rate : project.rate;
      return { ...project, rate, currency: DEFAULT_CURRENCY };
    }),
    invoices: planner.invoices.map((invoice) => {
      const lines = invoice.lines.map((line) => ({
        ...line,
        unit: unitOf(line.unit),
      }));
      if (isCurrency(invoice.currency)) return { ...invoice, lines };
      const same = example.invoices.find(({ id }) => id === invoice.id);
      return {
        ...invoice,
        currency: DEFAULT_CURRENCY,
        lines: lines.map((line) => ({
          ...line,
          price:
            same?.lines.find(({ id }) => id === line.id)?.price ?? line.price,
        })),
      };
    }),
  };
}

const LISTS = ['tasks', 'habits', 'workouts'];
const RECORDS = ['marks', 'weights'];

export function readPlanner(raw: unknown): Planner | null {
  if (hasShape(raw, [...LISTS, 'trees'], RECORDS))
    return withCurrentMoney(withCurrentTexts(withNewParts(raw as Planner)));
  if (hasShape(raw, LISTS, [...RECORDS, 'steps']))
    return withCurrentMoney(
      withCurrentTexts(withNewParts(fromV1(raw as PlannerV1)), true),
    );
  return null;
}
