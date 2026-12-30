// Validates stored data and converts older shapes to the current one.
import { isRecord, planDay } from '@/shared/lib/index.ts';
import { EXAMPLE_TREES } from './exampleTrees.ts';
import { examplePlanner } from './example.ts';
import { withCurrentTexts } from './legacyTexts.ts';
import { nameKey, withExercises } from '../growth/catalogue.ts';
import { withCourse, withPythonArea } from '../growth/course.ts';
import { healCourse } from '../growth/courseProgress.ts';
import { BY_DAY, BY_HABIT, LISTS } from './rows.ts';
import { STARTER_TEMPLATES } from '../templates/starters.ts';
import { CURRENCY_IDS, DEFAULT_CURRENCY } from '../work/projects.ts';
import type {
  Countdown,
  Currency,
  Habit,
  InvoiceLine,
  Planner,
  Task,
} from '../types.ts';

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

// These parts have been there from the start. All the others were added later, so they
// may be missing. If they are there, they have to be right: an empty list in place of a
// damaged one would delete it.
const FIRST = [
  'example',
  'workoutGoal',
  'tasks',
  'habits',
  'workouts',
  'trees',
  'marks',
  'weights',
] as const;
type First = (typeof FIRST)[number];
const isLater = (part: keyof Planner): part is Exclude<keyof Planner, First> =>
  !FIRST.some((first) => first === part);
const LATER_LISTS = LISTS.filter(isLater);
const LATER_RECORDS = [...BY_DAY, ...BY_HABIT].filter(isLater);
type OldPlanner = Pick<Planner, First> & Partial<Omit<Planner, First>>;

// Until 0.13 there was one date, that of the interview. Its countdown always gets
// the same id: old data is converted anew until the first change is stored.
function countdownsOf(planner: OldPlanner, interview: unknown): Countdown[] {
  const countdowns = planner.countdowns ?? [];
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

// The first part of a planner that is not what it should be, or null. Without
// `optional` any of the later ones may be missing.
export function damagedPart(raw: unknown, optional?: string[]): string | null {
  if (!isRecord(raw)) return null;
  const isWrong = (key: string, isRight: boolean) =>
    raw[key] === undefined
      ? optional !== undefined && !optional.includes(key)
      : !isRight;
  return (
    LATER_LISTS.find((key) => isWrong(key, Array.isArray(raw[key]))) ??
    LATER_RECORDS.find((key) => isWrong(key, isRecord(raw[key]))) ??
    null
  );
}

// Older data lacks goals and focus sessions (added in 0.4),
// projects, tracked time and invoices (added in 0.5), repeats (added in 0.6),
// countdowns, priorities and notes (added in 0.13), reviews (added in 0.16),
// events (added in 0.18), templates and starts of days (added in 0.19), the
// catalogue of exercises (added in 0.26), imports (added in 0.27), templates of
// workouts (added in 1.1), products and the journal of food (added in 1.7), meals
// and targets of a day (added in 1.8), habits planned for a day (added in 1.9), lessons and interviews
// (added in 1.35).
const withNewParts = ({
  interview,
  ...planner
}: OldPlanner & { interview?: unknown }): Planner => ({
  ...planner,
  countdowns: countdownsOf(planner, interview),
  priorities: planner.priorities ?? {},
  notes: planner.notes ?? {},
  events: planner.events ?? [],
  repeats: planner.repeats ?? [],
  goals: planner.goals ?? [],
  lessons: planner.lessons ?? [],
  interviews: planner.interviews ?? [],
  focus: planner.focus ?? [],
  projects: planner.projects ?? [],
  time: planner.time ?? [],
  invoices: planner.invoices ?? [],
  reviews: planner.reviews ?? [],
  templates: planner.templates ?? STARTER_TEMPLATES,
  workoutTemplates: planner.workoutTemplates ?? [],
  dayStarts: planner.dayStarts ?? {},
  exercises: planner.exercises ?? [],
  imports: planner.imports ?? [],
  ingredients: planner.ingredients ?? [],
  foodLogs: planner.foodLogs ?? [],
  meals: planner.meals ?? [],
  foodTargets: planner.foodTargets ?? {},
  habitDays: planner.habitDays ?? {},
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

/* Sets of a workout */

// Until format 3 a set was only its reps, null was one not done yet. The ids come
// from the places, so old data gets the same ones however often it is read. A value
// that is no number stays as it is: the check of a file refuses it.
const setFrom = (raw: unknown, id: string): unknown =>
  isRecord(raw)
    ? raw
    : {
        id,
        reps: raw,
        loadKg: null,
        completed: typeof raw === 'number' && raw > 0,
      };

export const withSets = (workout: unknown): unknown =>
  isRecord(workout) && Array.isArray(workout.items)
    ? {
        ...workout,
        items: workout.items.map((item: unknown, i) => {
          if (!isRecord(item) || !Array.isArray(item.sets)) return item;
          const id =
            typeof item.id === 'string'
              ? item.id
              : `${String(workout.id)}-${i}`;
          const sets = item.sets.map((set: unknown, j) =>
            setFrom(set, `${id}-${j}`),
          );
          return { ...item, id, sets };
        }),
      }
    : workout;

/* Rules of habits */

// Until format 6 a habit had one rule for all of its days. It becomes the first one.
// The marks stay as they are: who made them, the user or a workout, is not known.
export function withRules(raw: unknown): unknown {
  if (!isRecord(raw) || raw.rules !== undefined) return raw;
  const { days, target, unit, since, ...habit } = raw;
  const rule = { from: since, days, target, unit, source: 'manual' };
  return { ...habit, rules: [rule] };
}

// Workouts used to mark the habit with this name. Now the user is asked first.
export const withSuggestion = (raw: unknown): unknown =>
  isRecord(raw) && typeof raw.name === 'string' && nameKey(raw.name) === 'gym'
    ? { ...raw, suggest: 'gym' }
    : raw;

/* Reading */

// Grows when an older app could no longer read the plan, on the device as in a
// backup, or would spoil it. 2: countdowns in place of the date of the interview.
// 3: sets with weights. 4: the catalogue of exercises. 5: meals in the journal of food.
// 6: rules of habits. 7: the area of Python, lessons and interviews of its course.
export const PLAN_FORMAT = 7;
const FIRST_STORED = 3; // before it the plan stood alone
const FIRST_RULES = 6;
const FIRST_PYTHON = 7;

// The plan as it is stored. It stands under its format, so a tab with an older
// version finds no plan in it and says so, and does not write over it.
export const planText = (plan: Planner) =>
  JSON.stringify({ format: PLAN_FORMAT, plan });

const FIRST_LISTS = ['tasks', 'habits', 'workouts'];
const FIRST_RECORDS = ['marks', 'weights'];

// Takes what planText makes, or a plan alone, as it was stored before format 3.
export function readPlanner(raw: unknown): Planner | null {
  const planner = readFormat(raw);
  const isNow = isRecord(raw) && Number(raw.format) >= FIRST_PYTHON;
  // A step may be done with no lesson behind it: before format 7 there were none.
  return (
    planner &&
    healCourse(isNow ? planner : withPythonArea(planner), planDay(Date.now()))
  );
}

function readFormat(raw: unknown): Planner | null {
  if (!isRecord(raw)) return null;
  if (raw.format !== undefined)
    return Number.isInteger(raw.format) &&
      Number(raw.format) >= FIRST_STORED &&
      Number(raw.format) <= PLAN_FORMAT
      ? Number(raw.format) < FIRST_RULES
        ? readOldHabits(raw.plan)
        : readPlan(raw.plan)
      : null;
  return readOldHabits(
    Array.isArray(raw.workouts)
      ? { ...raw, workouts: raw.workouts.map(withSets) }
      : raw,
  );
}

// The name is looked at after the texts are up to date.
function readOldHabits(raw: unknown): Planner | null {
  if (!isRecord(raw) || !Array.isArray(raw.habits)) return readPlan(raw);
  const old = new Set(
    raw.habits.flatMap((habit: unknown) =>
      isRecord(habit) && habit.rules === undefined ? habit.id : [],
    ),
  );
  const planner = readPlan({ ...raw, habits: raw.habits.map(withRules) });
  return (
    planner && {
      ...planner,
      habits: planner.habits.map((habit) =>
        old.has(habit.id) ? (withSuggestion(habit) as Habit) : habit,
      ),
    }
  );
}

// The names of exercises are looked up last, after the texts are up to date.
const withCurrentParts = (planner: Planner, old = false) =>
  withCourse(
    withExercises(
      withCurrentMoney(withCurrentTexts(withNewParts(planner), old)),
    ),
  );

function readPlan(raw: unknown): Planner | null {
  if (damagedPart(raw)) return null;
  if (hasShape(raw, [...FIRST_LISTS, 'trees'], FIRST_RECORDS))
    return withCurrentParts(raw as Planner);
  if (hasShape(raw, FIRST_LISTS, [...FIRST_RECORDS, 'steps']))
    return withCurrentParts(fromV1(raw as PlannerV1), true);
  return null;
}
