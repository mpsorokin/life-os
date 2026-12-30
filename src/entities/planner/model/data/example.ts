// Made-up data, shown until the first change.
// Dates are relative to today, so the example is always fresh.
import {
  addDays,
  daysBetween,
  isSame,
  mondayOf,
  weekdayOf,
} from '@/shared/lib/index.ts';
import { isCourse, withCourse } from '../growth/course.ts';
import { EXAMPLE_TREES } from './exampleTrees.ts';
import { goalYear } from '../growth/goals.ts';
import { restartHabit } from '../growth/habits.ts';
import { itemOf } from '../growth/sets.ts';
import { STARTER_TEMPLATES } from '../templates/starters.ts';
import { momentOf } from '../work/time.ts';
import type {
  CalendarEvent,
  Direction,
  Goal,
  Habit,
  HabitSource,
  Invoice,
  Planner,
  Project,
  Repeat,
  Task,
  TimeEntry,
} from '../types.ts';

export const DAYS = 80;
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

// A number from 0 to 1, stable per key: the example survives a reload unchanged.
function chance(key: string): number {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function exampleHabits(since: string): Habit[] {
  const habit = (
    id: string,
    name: string,
    color: string,
    days = EVERY_DAY,
    target = 1,
    unit: string | null = null,
    source: HabitSource = 'manual',
  ): Habit => ({
    id,
    name,
    color,
    rules: [{ from: since, days, target, unit, source }],
  });
  return [
    habit('gym', 'Gym', '#22604f', [2, 4, 6], 1, null, 'gym'),
    habit('task', 'Solve a problem', '#b8432b', [1, 2, 3, 4, 5]),
    habit('water', 'Water', '#3f7fb5', EVERY_DAY, 8, 'glasses'),
    habit('read', 'Read for 20 minutes', '#a8701a'),
    habit('sleep', 'In bed by 23:30', '#75628f'),
  ];
}

function exampleTasks(today: string): Task[] {
  const task = (
    id: string,
    offset: number | null,
    time: string | null,
    title: string,
    dir: Direction,
    extra: Partial<Task> = {},
  ): Task => ({
    id,
    title,
    date: offset === null ? null : addDays(today, offset),
    time,
    dir,
    done: false,
    ...extra,
  });
  const step = (skill: string, index: number) => ({
    step: { skill, step: `${skill}-${index}` },
  });
  const done = { done: true };
  return [
    task('a', 0, '09:00', 'Review closures and this', 'front', done),
    task('b', 0, '12:30', 'Solve 3 prefix sum problems', 'alg', {
      minutes: 90,
      ...step('arrays', 1),
      main: true,
    }),
    task(
      'c',
      0,
      '16:00',
      'Write a generic function with a constraint',
      'front',
      step('ts', 1),
    ),
    task('d', 0, '19:00', 'Workout: upper body', 'gym', {
      ...step('pullups', 1),
      minutes: 75,
      training: {},
    }),
    task('e', 0, null, 'Pick up a parcel', 'life'),
    task('f', 1, '11:00', 'Call with a recruiter', 'life', { minutes: 30 }),
    task(
      'g',
      1,
      null,
      'Draw the call tree for Fibonacci',
      'alg',
      step('recursion', 0),
    ),
    task('h', 2, '12:00', 'Workout', 'gym', { training: {} }),
    task(
      'i',
      3,
      null,
      'Go through the project with the keyboard only',
      'front',
      step('a11y', 0),
    ),
    task('j', -1, '10:00', 'Solve 5 traversal problems', 'alg', done),
    task('k', -1, null, 'Reply to emails', 'life', done),
    task('l', -2, '19:00', 'Workout', 'gym', { ...done, training: {} }),
    task('m', -3, null, 'Make a plan for the week', 'life', done),
    task('n', null, null, 'Update my CV', 'life', {
      created: addDays(today, -12),
      minutes: 90,
    }),
    task('o', null, null, 'Book a dentist appointment', 'life', {
      created: addDays(today, -2),
    }),
    task('k1', null, null, 'Build the menu page', 'front', {
      project: 'p1',
      doing: true,
      created: addDays(today, -6),
    }),
    task('k2', null, null, 'Table booking form', 'front', {
      project: 'p1',
      due: { date: addDays(today, 3), time: '18:00' },
      created: addDays(today, -5),
    }),
    task('k4', null, null, 'Learn to play the ukulele', 'life', {
      someday: true,
      created: addDays(today, -20),
    }),
    task('k3', null, null, 'Prepare interview questions', 'life', {
      week: mondayOf(today),
    }),
  ];
}

function exampleEvents(today: string): CalendarEvent[] {
  const tomorrow = addDays(today, 1);
  return [
    {
      id: 'e1',
      kind: 'event',
      title: 'Lunch with a friend',
      date: tomorrow,
      time: '13:00',
      end: { date: tomorrow, time: '14:00' },
      dir: 'life',
    },
    {
      id: 'e2',
      kind: 'block',
      title: 'A quiet evening',
      date: today,
      time: '21:00',
      end: { date: today, time: '22:30' },
      dir: 'life',
    },
  ];
}

const exampleRepeat = (today: string): Repeat => {
  const start = addDays(today, 1);
  return {
    id: 'r1',
    rule: { unit: 'week', every: 1, days: [weekdayOf(start)] },
    start,
    until: null,
    skip: [],
    weekly: false,
    task: {
      title: 'Client call',
      time: '15:00',
      minutes: 30,
      dir: 'front',
      project: 'p1',
    },
  };
};

const EXAMPLE_PROJECTS: Project[] = [
  {
    id: 'p1',
    name: 'Café website',
    client: 'Morning Café',
    color: '#a8701a',
    rate: 40_00,
    currency: 'USD',
    archived: false,
  },
  {
    id: 'p2',
    name: 'My planner',
    client: '',
    color: '#3f7fb5',
    rate: null,
    currency: 'USD',
    archived: false,
  },
];

function exampleTime(today: string): TimeEntry[] {
  const entry = (
    id: string,
    ago: number,
    from: string,
    to: string,
    project: string,
    note: string,
    extra: Partial<TimeEntry> = {},
  ): TimeEntry => {
    const date = addDays(today, -ago);
    return {
      id,
      project,
      note,
      date,
      start: momentOf(date, from),
      end: momentOf(date, to),
      ...extra,
    };
  };
  return [
    entry('t1', 16, '10:00', '14:00', 'p1', 'Home page mockup', {
      invoice: 'v1',
    }),
    entry('t2', 15, '11:00', '14:30', 'p1', 'Home page build', {
      invoice: 'v1',
    }),
    entry('t3', 3, '10:00', '12:15', 'p1', 'Menu page'),
    entry('t4', 2, '15:00', '16:30', 'p2', 'Dragging tasks'),
    entry('t5', 2, '10:30', '12:00', 'p1', 'Call and fixes'),
    entry('t6', 1, '11:15', '13:00', 'p1', 'Menu page'),
  ];
}

const exampleInvoice = (today: string): Invoice => ({
  id: 'v1',
  number: `${addDays(today, -14).slice(0, 4)}-001`,
  date: addDays(today, -14),
  due: today,
  from: 'First Last\nPayment details',
  to: 'Morning Café',
  currency: 'USD',
  lines: [
    {
      id: 'v1-0',
      title: 'Home page mockup',
      quantity: 4,
      unit: 'h',
      price: 40_00,
    },
    {
      id: 'v1-1',
      title: 'Home page build',
      quantity: 3.5,
      unit: 'h',
      price: 40_00,
    },
  ],
  note: 'Thank you for your business!',
  paid: true,
});

function exampleGoals(today: string): Goal[] {
  const goal = (
    id: string,
    title: string,
    why: string,
    color: string,
    steps: [text: string, month: number | null, done?: boolean][],
    extra: Partial<Goal> = {},
  ): Goal => ({
    id,
    year: goalYear(today),
    title,
    why,
    color,
    steps: steps.map(([text, month, done = false], i) => ({
      id: `${id}-${i}`,
      text,
      month,
      done,
    })),
    ...extra,
  });
  const lastDay = `${goalYear(today)}-12-31`;
  const inDays = (count: number) => {
    const day = addDays(today, count);
    return day < lastDay ? day : lastDay;
  };
  return [
    goal(
      'g1',
      'A frontend job',
      'Do what I enjoy',
      '#6b45b8',
      [
        ['Update my CV', 1, true],
        ['Go through five interviews', 3],
        ['Get an offer', 5],
      ],
      {
        due: inDays(150),
        skills: ['async', 'ts'],
        milestones: [
          {
            id: 'g1-m0',
            title: 'A mock interview',
            date: addDays(today, 40),
            criterion: 'An hour with a friend, two problems solved',
            steps: ['async/async-0', 'ts/ts-1'],
          },
        ],
      },
    ),
    goal('g2', 'Run 10 km', 'Feel strong', '#22604f', [
      ['Run three times a week', 2],
      ['Sign up for a race', 4],
      ['The race', 6],
    ]),
    goal(
      'g3',
      'Read 24 books',
      'Two a month',
      '#a8701a',
      [
        ['Make a list', 1, true],
        ['Finish the sixth', 3],
        ['Finish the twelfth', null],
      ],
      {
        due: lastDay,
        progress: { kind: 'numeric', target: 24, unit: 'books' },
        records: [
          { id: 'g3-r0', date: addDays(today, -19), value: 1 },
          { id: 'g3-r1', date: addDays(today, -4), value: 1 },
        ],
      },
    ),
  ];
}

export function examplePlanner(today: string): Planner {
  const habits = exampleHabits(addDays(today, -DAYS));
  const planner: Planner = {
    example: true,
    workoutGoal: 3,
    countdowns: [
      {
        id: 'c1',
        title: 'Technical interview',
        date: addDays(today, 21),
        time: '11:00',
        link: { kind: 'tree', id: 'algorithms' },
        days: EVERY_DAY,
      },
    ],
    priorities: { [mondayOf(today)]: ['b', 'k3'] },
    notes: {},
    tasks: exampleTasks(today),
    events: exampleEvents(today),
    repeats: [exampleRepeat(today)],
    habits,
    marks: {},
    habitDays: {},
    weights: {},
    workouts: [],
    exercises: [],
    trees: EXAMPLE_TREES,
    goals: exampleGoals(today),
    lessons: [],
    interviews: [],
    focus: [{ id: 'f1', date: today, minutes: 25 }],
    projects: EXAMPLE_PROJECTS,
    time: exampleTime(today),
    invoices: [exampleInvoice(today)],
    reviews: [],
    templates: STARTER_TEMPLATES,
    workoutTemplates: [],
    dayStarts: {},
    imports: [],
    ingredients: [],
    foodLogs: [],
    meals: [],
    foodTargets: {},
  };

  for (let ago = DAYS; ago >= 0; ago--) {
    const date = addDays(today, -ago);
    const marks: Record<string, number> = {};
    for (const { id, rules } of habits) {
      const { days = [], target = 1 } = rules[0] ?? {};
      if (!days.includes(weekdayOf(date))) continue;
      if (ago === 0 && id !== 'water' && id !== 'task') continue;
      const luck = chance(id + date) + (DAYS - ago) / 400;
      if (target > 1)
        marks[id] = ago === 0 ? 3 : Math.min(target, 3 + Math.floor(luck * 8));
      else if (ago === 0 || luck > (id === 'gym' ? 0.12 : 0.38)) marks[id] = 1;
    }
    planner.marks[date] = marks;

    if (ago > 0 && ago < 45 && chance(`kg${date}`) > 0.25)
      planner.weights[date] = Number(
        (80.6 + ago * 0.045 + chance(`w${date}`) * 1.1).toFixed(1),
      );

    // The workout itself says it, a mark is for the days before the journal.
    if (marks.gym && ago > 0 && ago < 36) {
      delete marks.gym;
      const up = Math.floor((36 - ago) / 9);
      planner.workouts.push({
        id: `d${ago}`,
        date,
        name: 'Upper body',
        done: true,
        items: [
          itemOf(`d${ago}-0`, 'Pull-ups', [5 + up, 5 + up, 4 + up]),
          itemOf(`d${ago}-1`, 'Dips', [8 + up, 7 + up, 6 + up]),
          itemOf(`d${ago}-2`, 'Push-ups', [30, 26 + up, 22 + up]),
          itemOf(`d${ago}-3`, 'Bench press', [8, 8, 6], 40 + 2.5 * up),
        ],
      });
    }
  }
  return withCourse(planner);
}

// Example entries have short ids, the user's own entries have long ones.
export const isExampleId = (id: string) =>
  /^([a-o]|[cdefgkprtv]\d+)(@[\d-]+)?$/.test(id);

/* What the user has put into the example */

const SOME_DAY = '2026-12-24';
const EXAMPLE_HABITS = new Set(exampleHabits(SOME_DAY).map(({ id }) => id));
const EXAMPLE_STEPS = new Map(
  EXAMPLE_TREES.flatMap((t) =>
    t.skills.flatMap((s) => s.steps.map((x) => [x.id, x.done] as const)),
  ),
);

// The day the example in a plan was made for. It is not stored, but every made-up entry
// with a date tells it, and those that were moved by hand are outvoted.
function madeOn(planner: Planner): string | null {
  const votes = new Map<string, number>();
  const vote = (day: string) => votes.set(day, (votes.get(day) ?? 0) + 1);
  for (const { id, date } of planner.workouts) {
    const ago = /^d(\d+)$/.exec(id)?.[1];
    if (ago) vote(addDays(date, Number(ago)));
  }
  const dated = ({ tasks, time, focus }: Planner) =>
    [...tasks, ...time, ...focus].flatMap(({ id, date }) =>
      date === null ? [] : [[id, date] as const],
    );
  const usual = new Map(dated(examplePlanner(SOME_DAY)));
  for (const [id, date] of dated(planner)) {
    const same = usual.get(id);
    if (same) vote(addDays(date, daysBetween(same, SOME_DAY)));
  }
  const [most] = [...votes].sort(([, a], [, b]) => b - a);
  return most?.[0] ?? null;
}

const CHANGEABLE = [
  'tasks',
  'events',
  'repeats',
  'workouts',
  'goals',
  'focus',
  'projects',
  'time',
  'invoices',
  'countdowns',
] as const satisfies (keyof Planner)[];

const nameOf = (entry: object) =>
  ['title', 'name', 'number', 'note']
    .map((key) => (entry as Record<string, unknown>)[key])
    .find((text): text is string => typeof text === 'string' && text !== '') ??
  'Focus';

export interface OwnInExample {
  weights: Planner['weights'];
  marks: Planner['marks'];
  steps: string[]; // of the built-in roadmaps, ticked by the user
  entries: number; // tasks, goals, workouts and the like that the user has added
  changed: string[]; // names of made-up entries that the user has changed
}

// The example is always made in the same way (example.test.ts keeps it so), so it is
// made again and what differs from it is the user's. Only a value that repeats the
// made-up one cannot be told from it.
export function ownInExample(planner: Planner): OwnInExample {
  const day = madeOn(planner);
  const example = day === null ? null : examplePlanner(day);
  const trained = new Set(example?.workouts.map(({ date }) => date));
  // Until 1.9 the example had a mark next to each workout too.
  const madeUp = (date: string, habit: string) =>
    example?.marks[date]?.[habit] ??
    (habit === 'gym' && trained.has(date) ? 1 : 0);
  const marks = Object.entries(planner.marks).flatMap(([date, values]) => {
    const own = Object.entries(values).filter(
      ([habit, value]) => value > 0 && value !== madeUp(date, habit),
    );
    return own.length > 0 ? [[date, Object.fromEntries(own)] as const] : [];
  });
  const lists = CHANGEABLE.flatMap((part) =>
    planner[part]
      .filter(({ id }) => !isCourse(id)) // it is not made up and stays
      .map((entry) => ({
        entry,
        was: example?.[part].find(({ id }) => id === entry.id),
      })),
  );
  return {
    weights: Object.fromEntries(
      Object.entries(planner.weights).filter(
        ([date, kg]) => kg !== example?.weights[date],
      ),
    ),
    marks: Object.fromEntries(marks),
    steps: planner.trees.flatMap((tree) =>
      tree.skills.flatMap((skill) =>
        skill.steps.flatMap(({ id, done }) =>
          done && EXAMPLE_STEPS.get(id) === false ? id : [],
        ),
      ),
    ),
    entries: lists.filter(({ entry }) => !isExampleId(entry.id)).length,
    changed: lists.flatMap(({ entry, was }) =>
      was && !isSame(was, entry) ? nameOf(entry) : [],
    ),
  };
}

// A made-up habit begins anew: on the first day the user has marked, or else now.
function restarted(
  habit: Habit,
  marks: Planner['marks'],
  today: string,
): Habit {
  if (!EXAMPLE_HABITS.has(habit.id)) return habit;
  const [first = today] = Object.keys(marks)
    .filter((day) => marks[day]?.[habit.id] !== undefined)
    .sort();
  const day = first < today ? first : today;
  const breaks = habit.breaks?.filter(({ to }) => to === null || to >= day);
  const weeks = Object.entries(habit.weekGoals ?? {}).filter(
    ([monday]) => monday >= mondayOf(day),
  );
  return {
    ...restartHabit(habit, day),
    ...(breaks?.length && { breaks }),
    ...(weeks.length > 0 && { weekGoals: Object.fromEntries(weeks) }),
  };
}

// Clean start: what is made up goes away, all that the user has written stays. Habits
// and trees stay too, as a starting point.
export function cleanStart(planner: Planner, today: string): Planner {
  const own = ownInExample(planner);
  return {
    example: false,
    workoutGoal: planner.workoutGoal,
    countdowns: planner.countdowns
      .filter((countdown) => !isExampleId(countdown.id))
      .map((countdown) =>
        countdown.link && isExampleId(countdown.link.id)
          ? { ...countdown, link: undefined }
          : countdown,
      ),
    priorities: Object.fromEntries(
      Object.entries(planner.priorities).map(([monday, ids]) => [
        monday,
        ids.filter((id) => !isExampleId(id)),
      ]),
    ),
    notes: planner.notes,
    tasks: planner.tasks
      .filter((task) => !isExampleId(task.id))
      .map((task) =>
        task.project && isExampleId(task.project)
          ? { ...task, project: undefined }
          : task,
      ),
    events: planner.events
      .filter((event) => !isExampleId(event.id))
      .map((event) =>
        event.project && isExampleId(event.project)
          ? { ...event, project: undefined }
          : event,
      ),
    repeats: planner.repeats
      .filter((repeat) => !isExampleId(repeat.id))
      .map((repeat) =>
        repeat.task.project && isExampleId(repeat.task.project)
          ? { ...repeat, task: { ...repeat.task, project: undefined } }
          : repeat,
      ),
    habits: planner.habits.map((habit) => restarted(habit, own.marks, today)),
    marks: own.marks,
    habitDays: planner.habitDays, // the example plans none
    weights: own.weights,
    workouts: planner.workouts
      .filter((w) => !isExampleId(w.id))
      .map((w) =>
        w.taskId && isExampleId(w.taskId) ? { ...w, taskId: undefined } : w,
      ),
    exercises: planner.exercises,
    goals: planner.goals
      .filter((goal) => !isExampleId(goal.id))
      .map((goal) =>
        goal.projects?.some(isExampleId)
          ? {
              ...goal,
              projects: goal.projects.filter((id) => !isExampleId(id)),
            }
          : goal,
      ),
    lessons: planner.lessons,
    interviews: planner.interviews,
    focus: planner.focus.filter((f) => !isExampleId(f.id)),
    projects: planner.projects.filter((p) => !isExampleId(p.id)),
    time: planner.time
      .filter((entry) => !isExampleId(entry.id))
      .map((entry) =>
        entry.project && isExampleId(entry.project)
          ? { ...entry, project: null }
          : entry,
      ),
    invoices: planner.invoices.filter((invoice) => !isExampleId(invoice.id)),
    reviews: [], // they have counted the made-up tasks
    templates: planner.templates.map((template) =>
      template.kind === 'week'
        ? template
        : {
            ...template,
            items: template.items
              .filter(({ repeat }) => !repeat || !isExampleId(repeat))
              .map((item) =>
                item.project && isExampleId(item.project)
                  ? { ...item, project: undefined }
                  : item,
              ),
          },
    ),
    workoutTemplates: planner.workoutTemplates,
    dayStarts: planner.dayStarts,
    imports: planner.imports,
    ingredients: planner.ingredients,
    foodLogs: planner.foodLogs,
    meals: planner.meals,
    foodTargets: planner.foodTargets,
    trees: planner.trees.map((tree) => ({
      ...tree,
      skills: tree.skills.map((skill) => ({
        ...skill,
        steps: skill.steps.map((step) =>
          EXAMPLE_STEPS.get(step.id) ? { ...step, done: false } : step,
        ),
      })),
    })),
  };
}
