// A strict check of a planner from a file. The data on the device is read
// leniently (migrate.ts), but a file is refused before it replaces anything.
import {
  isBoolean,
  isDay,
  isRecord,
  isText,
  isTime,
  mondayOf,
  oneOf,
} from '@/shared/lib/index.ts';
import { BASE_MEALS, BASE_PRODUCTS } from '../growth/baseFood.ts';
import { lostSources } from '../growth/goalParts.ts';
import { MUSCLE_IDS } from '../growth/catalogue.ts';
import { isFilled } from '../growth/sets.ts';
import { WORKOUT_CATEGORY_IDS } from '../growth/workoutTemplates.ts';
import { DIRECTION_IDS } from '../planner.ts';
import { MAX_PRIORITIES } from '../tasks/priorities.ts';
import { findTask } from '../tasks/repeats.ts';
import { CURRENCY_IDS } from '../work/projects.ts';
import type {
  BoardColumn,
  CalendarEvent,
  DayStart,
  DayTemplate,
  Countdown,
  ExerciseDefinition,
  FocusSession,
  FoodPart,
  FoodTargets,
  Goal,
  GoalProgress,
  GoalRecord,
  GoalStep,
  GymImport,
  Habit,
  HabitBreak,
  HabitResult,
  HabitRule,
  Ingredient,
  IngredientLog,
  Interview,
  Invoice,
  InvoiceLine,
  Lesson,
  Meal,
  MealItem,
  MealLog,
  Milestone,
  Nutrients,
  Origin,
  Planner,
  Project,
  Repeat,
  RepeatRule,
  Review,
  ReviewChoice,
  ReviewItem,
  ReviewOutcome,
  ReviewPlan,
  ReviewTask,
  SetTarget,
  Skill,
  Step,
  Task,
  TemplateItem,
  TemplateWhen,
  TimeEntry,
  Training,
  Tree,
  WeekResult,
  WeekTemplate,
  Workout,
  WorkoutClock,
  WorkoutItem,
  WorkoutRest,
  WorkoutSet,
  WorkoutSource,
  WorkoutTemplate,
  WorkoutTemplateItem,
} from '../types.ts';

type Check = (value: unknown) => boolean;
// Every field of the type has to be here, so a new one is not forgotten.
type Fields<T> = { [K in keyof Required<T>]: Check };

const number: Check = (value) => Number.isFinite(value);
const amount: Check = (value) => number(value) && Number(value) >= 0;
const positive: Check = (value) => amount(value) && value !== 0;
const count: Check = (value) => Number.isInteger(value) && Number(value) >= 0;
const from1to =
  (max: number): Check =>
  (value) =>
    count(value) && Number(value) >= 1 && Number(value) <= max;
const day: Check = (value) => typeof value === 'string' && isDay(value);
const monday: Check = (value) =>
  day(value) && mondayOf(value as string) === value;
const id: Check = (value) => typeof value === 'string' && value !== '';
const orNull =
  (check: Check): Check =>
  (value) =>
    value === null || check(value);
const maybe =
  (check: Check): Check =>
  (value) =>
    value === undefined || check(value);
const listOf =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check);
const mapOf =
  (key: Check, check: Check): Check =>
  (value) =>
    isRecord(value) &&
    Object.keys(value).every(key) &&
    Object.values(value).every(check);

const wrongField = (value: unknown, fields: Record<string, Check>) =>
  isRecord(value)
    ? Object.keys(fields).find((key) => !fields[key]?.(value[key]))
    : 'planner';
const shape =
  <T>(fields: Fields<T>): Check =>
  (value) =>
    wrongField(value, fields) === undefined;
// Entries with ids, none of which comes twice
const entries =
  <T>(fields: Fields<T>): Check =>
  (value) =>
    listOf(shape(fields))(value) &&
    new Set((value as { id: string }[]).map((item) => item.id)).size ===
      (value as unknown[]).length;

const weekdays = listOf(from1to(7));
const direction = oneOf(...DIRECTION_IDS);
const currency = oneOf(...CURRENCY_IDS);
const time = orNull(isTime);

const RULE: Fields<RepeatRule> = {
  unit: oneOf('day', 'week', 'month', 'year'),
  every: from1to(1000),
  days: maybe(weekdays),
  monthDay: maybe(from1to(31)),
};
const STEP: Fields<Step> = { id, text: isText, done: isBoolean };
const GOAL_STEP: Fields<GoalStep> = {
  ...STEP,
  month: orNull(from1to(12)),
  optional: maybe(isBoolean),
};
const MILESTONE: Fields<Milestone> = {
  id,
  title: isText,
  date: day,
  criterion: isText,
  steps: listOf(id),
  moved: maybe(listOf(day)),
  completed: maybe(day),
};
const RECORD: Fields<GoalRecord> = { id, date: day, value: number };

type Kind = GoalProgress['kind'];
type ProgressOf<K extends Kind> = Extract<GoalProgress, { kind: K }>;
const PERIOD = { from: day, to: orNull(day) };
const PROGRESS: { [K in Kind]: Fields<ProgressOf<K>> } = {
  checklist: { kind: isText },
  roadmap: { kind: isText },
  numeric: { kind: isText, target: amount, unit: isText },
  frequency: {
    kind: isText,
    source: oneOf('workouts', 'focus', 'habit'),
    habit: maybe(id),
    count: oneOf('events', 'days'),
    target: amount,
    ...PERIOD,
  },
  duration: {
    kind: isText,
    source: oneOf('linked', 'focus'),
    minutes: amount,
    ...PERIOD,
  },
  value: {
    kind: isText,
    source: oneOf('records', 'weight'),
    start: number,
    target: number,
    unit: isText,
  },
  milestone: { kind: isText },
};
const progress: Check = (value) =>
  isRecord(value) &&
  typeof value.kind === 'string' &&
  Object.hasOwn(PROGRESS, value.kind) &&
  wrongField(value, PROGRESS[value.kind as Kind]) === undefined;
const SKILL: Fields<Skill> = {
  id,
  name: isText,
  icon: isText,
  note: isText,
  requires: listOf(id),
  steps: entries(STEP),
};
const TARGET: Fields<SetTarget> = {
  reps: orNull(from1to(999)),
  loadKg: orNull(amount),
};
const SET: Fields<WorkoutSet> = {
  id,
  reps: orNull(count),
  loadKg: orNull(amount),
  completed: isBoolean,
  target: maybe(shape(TARGET)),
};
const WORKOUT_ITEM: Fields<WorkoutItem> = {
  id,
  exerciseId: id,
  exercise: isText,
  sets: (value) =>
    entries(SET)(value) &&
    (value as WorkoutSet[]).every((set) => !set.completed || isFilled(set)),
  loadUnclear: maybe(isBoolean),
  groupId: maybe(id),
};
const COLUMN: Fields<BoardColumn> = {
  id,
  name: isText,
  stage: oneOf('todo', 'doing', 'done'),
};
const LINE: Fields<InvoiceLine> = {
  id,
  title: isText,
  quantity: number,
  unit: oneOf('h', 'pcs'),
  price: number,
  minutes: maybe(count),
};

const ORIGIN: Fields<Origin> = {
  template: id,
  item: id,
  day,
  at: orNull(count),
  minutes: amount,
  byHand: maybe(isBoolean),
};
const TRAINING: Fields<Training> = { template: maybe(id) };
const TASK: Fields<Task> = {
  id,
  title: isText,
  date: orNull(day),
  time,
  night: maybe(isBoolean),
  minutes: maybe(amount),
  dir: direction,
  done: isBoolean,
  main: maybe(isBoolean),
  step: maybe(shape<Task['step'] & {}>({ skill: id, step: id })),
  goal: maybe(shape<Task['goal'] & {}>({ goal: id, step: id })),
  prepares: maybe(id),
  project: maybe(id),
  doing: maybe(isBoolean),
  column: maybe(id),
  week: maybe(day),
  someday: maybe(isBoolean),
  due: maybe(shape<Task['due'] & {}>({ date: day, time })),
  created: maybe(day),
  origin: maybe(shape(ORIGIN)),
  training: maybe(shape(TRAINING)),
  doneBy: maybe(id),
};
const REPEAT: Fields<Repeat> = {
  id,
  rule: shape(RULE),
  start: day,
  until: orNull(day),
  skip: listOf(day),
  weekly: isBoolean,
  due: maybe(shape<Repeat['due'] & {}>({ after: number, time })),
  task: shape<Repeat['task']>({
    title: isText,
    time,
    night: maybe(isBoolean),
    minutes: maybe(amount),
    dir: direction,
    project: maybe(id),
    training: maybe(shape(TRAINING)),
  }),
};
const EVENT: Fields<CalendarEvent> = {
  id,
  kind: oneOf('event', 'block', 'reminder'),
  title: isText,
  date: day,
  time: isTime,
  end: orNull(shape<CalendarEvent['end'] & {}>({ date: day, time: isTime })),
  dir: direction,
  project: maybe(id),
  origin: maybe(shape(ORIGIN)),
};

type When<K extends TemplateWhen['kind']> = Extract<TemplateWhen, { kind: K }>;
const WHEN: { [K in TemplateWhen['kind']]: Fields<When<K>> } = {
  clock: { kind: isText, time: isTime },
  start: { kind: isText, after: count },
  previous: { kind: isText, after: count },
  free: { kind: isText },
};
const when: Check = (value) =>
  isRecord(value) &&
  typeof value.kind === 'string' &&
  Object.hasOwn(WHEN, value.kind) &&
  wrongField(value, WHEN[value.kind as TemplateWhen['kind']]) === undefined;
const ITEM: Fields<TemplateItem> = {
  id,
  kind: oneOf('task', 'event', 'block', 'reminder'),
  title: isText,
  minutes: count,
  dir: direction,
  project: maybe(id),
  when,
  optional: maybe(isBoolean),
  main: maybe(isBoolean),
  from: maybe(isTime),
  to: maybe(isTime),
  pause: maybe(count),
  split: maybe(isBoolean),
  repeat: maybe(id),
};
const DAY_TEMPLATE: Fields<DayTemplate> = {
  id,
  kind: oneOf('day'),
  name: isText,
  items: entries(ITEM),
  archived: maybe(isBoolean),
};
const WEEK_TEMPLATE: Fields<WeekTemplate> = {
  id,
  kind: oneOf('week'),
  name: isText,
  days: (value) =>
    listOf(orNull(id))(value) && (value as unknown[]).length === 7,
  results: entries<WeekTemplate['results'][number]>({ id, title: isText }),
  archived: maybe(isBoolean),
};
const DAY_START: Fields<DayStart> = {
  template: id,
  start: count,
  until: count,
  off: listOf(id),
};
const HABIT_RULE: Fields<HabitRule> = {
  from: day,
  days: weekdays,
  perWeek: maybe(from1to(7)),
  target: from1to(1_000_000),
  unit: orNull(isText),
  source: oneOf('manual', 'gym', 'weight', 'nutrition'),
};
// At least one, each later than the one before it
const habitRules: Check = (value) =>
  listOf(shape(HABIT_RULE))(value) &&
  (value as HabitRule[]).length > 0 &&
  (value as HabitRule[]).every(
    ({ from }, i, rules) => i === 0 || (rules[i - 1]?.from ?? '') < from,
  );
const habitBreak: Check = (value) =>
  shape<HabitBreak>({
    kind: oneOf('pause', 'archive'),
    from: day,
    to: orNull(day),
  })(value) && ((value as HabitBreak).to ?? '9') >= (value as HabitBreak).from;
const HABIT: Fields<Habit> = {
  id,
  name: isText,
  color: isText,
  rules: habitRules,
  breaks: maybe(listOf(habitBreak)),
  weekGoals: maybe(mapOf(monday, from1to(7))),
  remind: maybe(isTime),
  suggest: maybe(oneOf('gym')),
};
const WORKOUT: Fields<Workout> = {
  id,
  date: day,
  name: isText,
  done: isBoolean,
  items: entries(WORKOUT_ITEM),
  minutes: maybe(amount),
  clock: maybe(
    shape<WorkoutClock>({
      startedAt: number,
      pausedMs: amount,
      pausedAt: maybe(number),
    }),
  ),
  rest: maybe(shape<WorkoutRest>({ set: id, endsAt: number })),
  source: maybe(shape<WorkoutSource>({ key: id, batch: id })),
  template: maybe(shape<Workout['template'] & {}>({ id, name: isText })),
  taskId: maybe(id),
};
const WORKOUT_TEMPLATE: Fields<WorkoutTemplate> = {
  id,
  name: isText,
  category: maybe(oneOf(...WORKOUT_CATEGORY_IDS)),
  items: entries<WorkoutTemplateItem>({
    id,
    exerciseId: id,
    exercise: isText,
    sets: entries<WorkoutTemplateItem['sets'][number]>({ id, ...TARGET }),
    groupId: maybe(id),
  }),
  archived: maybe(isBoolean),
};
const IMPORT: Fields<GymImport> = {
  id,
  at: number,
  workouts: listOf(id),
  weights: mapOf(
    day,
    shape<GymImport['weights'][string]>({ was: orNull(amount), now: amount }),
  ),
  exercises: listOf(id),
};
const EXERCISE: Fields<ExerciseDefinition> = {
  id,
  name: isText,
  aliases: listOf(isText),
  muscle: orNull(oneOf(...MUSCLE_IDS)),
  equipment: maybe(isText),
  measure: oneOf('reps'),
  archived: maybe(isBoolean),
};
const per100 = shape<Nutrients>({
  kcal: amount,
  protein: amount,
  fat: amount,
  carbs: amount,
});
const INGREDIENT: Fields<Ingredient> = {
  id,
  name: isText,
  per100,
  archived: maybe(isBoolean),
};
const FOOD_LOG: Fields<IngredientLog> = {
  id,
  kind: oneOf('ingredient'),
  day,
  time: maybe(isTime),
  grams: positive,
  ingredientId: maybe(id),
  name: isText,
  per100,
};
// At least one product, none of them twice
const products =
  <T extends { ingredientId: string }>(fields: Fields<T>): Check =>
  (value) =>
    listOf(shape(fields))(value) &&
    (value as T[]).length > 0 &&
    new Set((value as T[]).map(({ ingredientId }) => ingredientId)).size ===
      (value as T[]).length;
const MEAL: Fields<Meal> = {
  id,
  name: isText,
  servings: positive,
  items: products<MealItem>({ ingredientId: id, grams: positive }),
  archived: maybe(isBoolean),
};
const MEAL_LOG: Fields<MealLog> = {
  id,
  kind: oneOf('meal'),
  day,
  time: maybe(isTime),
  servings: positive,
  mealId: maybe(id),
  name: isText,
  parts: products<FoodPart>({
    ingredientId: id,
    name: isText,
    per100,
    grams: positive,
  }),
};
const TARGETS: Fields<FoodTargets> = {
  kcal: orNull(amount),
  protein: orNull(amount),
  fat: orNull(amount),
  carbs: orNull(amount),
};
const TREE: Fields<Tree> = {
  id,
  name: isText,
  dir: direction,
  skills: entries(SKILL),
};
const GOAL: Fields<Goal> = {
  id,
  year: count,
  title: isText,
  why: isText,
  color: isText,
  steps: entries(GOAL_STEP),
  due: maybe(day),
  progress: maybe(progress),
  records: maybe(entries(RECORD)),
  skills: maybe(listOf(id)),
  projects: maybe(listOf(id)),
  milestones: maybe(entries(MILESTONE)),
  paused: maybe(isBoolean),
  completed: maybe(
    shape<Goal['completed'] & {}>({ date: day, result: isText, share: amount }),
  ),
};
const FOCUS: Fields<FocusSession> = {
  id,
  date: day,
  minutes: amount,
  task: maybe(id),
  start: maybe(number),
  end: maybe(number),
};
const PROJECT: Fields<Project> = {
  id,
  name: isText,
  client: isText,
  color: isText,
  rate: orNull(amount),
  currency,
  archived: isBoolean,
  columns: maybe(entries(COLUMN)),
};
const TIME: Fields<TimeEntry> = {
  id,
  project: orNull(id),
  task: maybe(id),
  note: isText,
  date: day,
  start: number,
  end: orNull(number),
  invoice: maybe(id),
  line: maybe(id),
};
const INVOICE: Fields<Invoice> = {
  id,
  number: isText,
  date: day,
  due: orNull(day),
  from: isText,
  to: isText,
  currency,
  lines: entries(LINE),
  note: isText,
  paid: isBoolean,
};
const COUNTDOWN: Fields<Countdown> = {
  id,
  title: isText,
  date: day,
  time,
  link: maybe(
    shape<Countdown['link'] & {}>({
      kind: oneOf('goal', 'project', 'tree'),
      id,
    }),
  ),
  days: weekdays,
  pinned: maybe(isBoolean),
  done: maybe(isBoolean),
};

const grade = oneOf('yes', 'partly', 'no');
const LESSON: Fields<Lesson> = {
  id,
  theory: maybe(day),
  practice: maybe(day),
  reviews: maybe(
    listOf(shape<(Lesson['reviews'] & {})[number]>({ day, grade })),
  ),
};
const INTERVIEW: Fields<Interview> = {
  id,
  date: day,
  answers: mapOf(id, grade),
  finished: maybe(day),
};

const doneOf = shape<WeekResult['tasks']>({ done: amount, total: amount });
const RESULT: Fields<WeekResult> = {
  tasks: doneOf,
  habits: doneOf,
  weekly: maybe(doneOf),
  each: maybe(
    entries<HabitResult>({
      id,
      name: isText,
      done: count,
      total: count,
      weekly: maybe(isBoolean),
    }),
  ),
  focus: amount,
  workouts: doneOf,
  steps: orNull(count),
  partial: maybe(isBoolean),
};
const REVIEW_TASK: Fields<ReviewTask> = {
  id,
  title: isText,
  date: orNull(day),
  done: isBoolean,
  moved: maybe(isBoolean),
};
const CHOICE: Fields<ReviewChoice> = {
  to: oneOf('next', 'day', 'inbox', 'someday', 'done', 'skip', 'leave'),
  date: maybe(day),
  seen: isText,
};
const PLAN: Fields<ReviewPlan> = {
  id,
  link: maybe(
    shape<ReviewPlan['link'] & {}>({
      kind: oneOf('goal', 'skill'),
      owner: id,
      step: id,
    }),
  ),
  date: maybe(orNull(day)),
};
const items = listOf(shape<ReviewItem>({ title: isText, date: maybe(day) }));
const OUTCOME: Fields<ReviewOutcome> = {
  moved: items,
  added: items,
  inbox: items,
  someday: items,
  done: items,
  closed: items,
  skipped: items,
  left: items,
  pinned: items,
  milestones: items,
};
const REVIEW: Fields<Review> = {
  id: monday,
  at: number,
  step: oneOf('results', 'sort', 'next', 'finish'),
  tasks: entries(REVIEW_TASK),
  result: shape(RESULT),
  before: shape(RESULT),
  steps: listOf(id),
  choices: mapOf(id, shape(CHOICE)),
  plans: entries(PLAN),
  top: maybe(listOf(id)),
  milestones: mapOf(id, day),
  helped: isText,
  change: isText,
  finished: maybe(
    shape<Review['finished'] & {}>({
      at: number,
      next: monday,
      outcome: shape(OUTCOME),
    }),
  ),
};

const topThree: Check = (value) =>
  listOf(id)(value) &&
  (value as string[]).length <= MAX_PRIORITIES &&
  new Set(value as string[]).size === (value as string[]).length;

// A template of a day and one of a week have different fields, and so do a product and
// a meal in the journal of food.
function fieldsOf(fields: Record<string, Check>, { kind }: { kind?: unknown }) {
  if (fields === DAY_TEMPLATE && kind === 'week') return WEEK_TEMPLATE;
  return fields === FOOD_LOG && kind === 'meal' ? MEAL_LOG : fields;
}

const LISTS = {
  tasks: ['Task', TASK],
  events: ['Event', EVENT],
  repeats: ['Repeating task', REPEAT],
  habits: ['Habit', HABIT],
  workouts: ['Workout', WORKOUT],
  exercises: ['Exercise', EXERCISE],
  trees: ['Roadmap', TREE],
  goals: ['Goal', GOAL],
  lessons: ['Lesson', LESSON],
  interviews: ['Interview', INTERVIEW],
  focus: ['Focus session', FOCUS],
  projects: ['Project', PROJECT],
  time: ['Tracked time', TIME],
  invoices: ['Invoice', INVOICE],
  countdowns: ['Countdown', COUNTDOWN],
  reviews: ['Weekly review', REVIEW],
  templates: ['Template', DAY_TEMPLATE],
  workoutTemplates: ['Workout template', WORKOUT_TEMPLATE],
  imports: ['Gym import', IMPORT],
  ingredients: ['Product', INGREDIENT],
  foodLogs: ['Food entry', FOOD_LOG],
  meals: ['Meal', MEAL],
} satisfies Partial<Record<keyof Planner, [string, Record<string, Check>]>>;

const REST: Fields<Omit<Planner, keyof typeof LISTS>> = {
  example: isBoolean,
  workoutGoal: count,
  priorities: mapOf(monday, topThree),
  notes: mapOf(day, isText),
  dayStarts: mapOf(day, shape(DAY_START)),
  foodTargets: mapOf(day, shape(TARGETS)),
  marks: mapOf(day, mapOf(id, amount)),
  habitDays: mapOf(day, mapOf(id, isBoolean)),
  weights: mapOf(day, amount),
};

const NAMES = ['title', 'name', 'number', 'note', 'date'];

// “Task 3 (Dentist)”
function label(what: string, item: unknown, index: number): string {
  const name =
    isRecord(item) &&
    NAMES.map((key) => item[key]).find(
      (text): text is string => typeof text === 'string' && text !== '',
    );
  return `${what} ${index + 1}${name ? ` (${name})` : ''}`;
}

// The first thing that is wrong, or null
export function plannerError(planner: Planner): string | null {
  const wrong = wrongField(planner, REST);
  if (wrong) return `“${wrong}” is damaged`;
  for (const [key, [what, fields]] of Object.entries(LISTS)) {
    const list: unknown = planner[key as keyof typeof LISTS];
    if (!Array.isArray(list)) return `“${key}” is damaged`;
    const seen = new Set<unknown>();
    for (const [index, item] of list.entries()) {
      if (!isRecord(item)) return `${label(what, item, index)} is damaged`;
      const field = wrongField(item, fieldsOf(fields, item));
      if (field) return `${label(what, item, index)} has a wrong “${field}”`;
      const own = item.id;
      if (seen.has(own)) return `${label(what, item, index)} is there twice`;
      seen.add(own);
    }
  }
  if (planner.time.filter(({ end }) => end === null).length > 1)
    return 'Two timers run at once';
  return null;
}

// Links to entries that are gone. The planner works without them, and a deleted
// task or habit may leave one, so this is not a reason to refuse a file.
export function lostLinks(planner: Planner): number {
  const ids = (list: { id: string }[]) => new Set(list.map((item) => item.id));
  const steps = new Set(
    [...planner.goals, ...planner.trees.flatMap((tree) => tree.skills)].flatMap(
      (owner) => owner.steps.map((step) => `${owner.id}/${step.id}`),
    ),
  );
  const projects = ids(planner.projects);
  const linked = {
    goal: ids(planner.goals),
    project: projects,
    tree: ids(planner.trees),
  };
  const invoices = ids(planner.invoices);
  const templates = ids(planner.templates);
  const repeats = ids(planner.repeats);
  const programs = ids(planner.workoutTemplates);
  const ingredients = ids([...planner.ingredients, ...BASE_PRODUCTS]);
  const meals = ids([...planner.meals, ...BASE_MEALS]);
  const milestones = ids(
    planner.goals.flatMap((goal) => goal.milestones ?? []),
  );
  const isLost = (link: string | null | undefined, among: Set<string>) =>
    Boolean(link) && !among.has(link ?? '');
  return [
    ...planner.tasks.flatMap(({ project, goal, step, prepares, training }) => [
      isLost(training?.template, programs),
      isLost(project, projects),
      isLost(prepares, milestones),
      isLost(goal && `${goal.goal}/${goal.step}`, steps),
      isLost(step && `${step.skill}/${step.step}`, steps),
    ]),
    ...planner.goals.flatMap((goal) => [
      ...lostSources(planner, goal).map(() => true),
      ...(goal.milestones ?? []).flatMap((milestone) =>
        milestone.steps.map((step) => isLost(step, steps)),
      ),
    ]),
    ...planner.repeats.flatMap(({ task }) => [
      isLost(task.project, projects),
      isLost(task.training?.template, programs),
    ]),
    ...planner.workouts.map(
      ({ taskId }) => taskId !== undefined && !findTask(planner, taskId),
    ),
    ...planner.events.map(({ project }) => isLost(project, projects)),
    ...planner.foodLogs.flatMap((log) =>
      log.kind === 'meal'
        ? [
            isLost(log.mealId, meals),
            ...log.parts.map((part) => isLost(part.ingredientId, ingredients)),
          ]
        : isLost(log.ingredientId, ingredients),
    ),
    ...planner.meals.flatMap(({ items }) =>
      items.map(({ ingredientId }) => isLost(ingredientId, ingredients)),
    ),
    ...planner.templates.flatMap((template) =>
      template.kind === 'week'
        ? template.days.map((id) => isLost(id, templates))
        : template.items.flatMap(({ project, repeat }) => [
            isLost(project, projects),
            isLost(repeat, repeats),
          ]),
    ),
    ...planner.time.flatMap(({ project, invoice }) => [
      isLost(project, projects),
      isLost(invoice, invoices),
    ]),
    ...planner.countdowns.map(
      ({ link }) => link && isLost(link.id, linked[link.kind]),
    ),
    ...planner.trees.flatMap(({ skills }) => {
      const known = ids(skills);
      return skills.flatMap(({ requires }) =>
        requires.map((skill) => isLost(skill, known)),
      );
    }),
  ].filter(Boolean).length;
}
