import type { IconName } from '@/shared/ui/index.ts';

export type Direction = 'alg' | 'front' | 'gym' | 'life';

// The latest moment to finish by. It is not the day the task is planned for.
export interface Deadline {
  date: string;
  time: string | null; // HH:MM, null: by the end of the day
}

export interface Task {
  id: string;
  title: string;
  date: string | null;
  time: string | null; // HH:MM
  minutes?: number; // how long it takes, an hour if not set
  dir: Direction;
  done: boolean;
  main?: boolean; // the main task of the day
  step?: { skill: string; step: string }; // the skill step this task closes
  goal?: { goal: string; step: string }; // the goal step this task closes
  project?: string;
  doing?: boolean; // in progress on the board
  column?: string; // the board column of its project
  week?: string; // Monday of the week to do it in, only without a date
  someday?: boolean; // put off, only without a date and a week
  due?: Deadline;
  created?: string; // the day it was written down, older tasks do not know it
}

export interface RepeatRule {
  unit: 'day' | 'week' | 'month' | 'year';
  every: number; // 2 = every other day, week…
  days?: number[]; // weeks only, 1 = Monday
  monthDay?: number; // months and years: 31 means the last day of a short month
}

// A repeating task. Its occurrences are worked out from the rule and are stored
// among the tasks only once something in them has changed.
export interface Repeat {
  id: string;
  rule: RepeatRule;
  start: string;
  until: string | null; // the last day, inclusive
  skip: string[]; // days without an occurrence
  weekly: boolean; // each one is for a whole week, not for a day
  due?: { after: number; time: string | null }; // days from the occurrence
  task: Pick<Task, 'title' | 'time' | 'minutes' | 'dir' | 'project'>;
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  days: number[]; // 1 = Monday
  target: number; // 1 = plain checkbox
  unit: string | null;
  since: string;
}

export interface Exercise {
  exercise: string;
  sets: (number | null)[]; // null: the set is not logged yet
}

export interface Workout {
  id: string;
  date: string;
  name: string;
  done: boolean;
  items: Exercise[];
}

export interface Step {
  id: string;
  text: string;
  done: boolean;
}

export interface Skill {
  id: string;
  name: string;
  icon: IconName;
  note: string;
  requires: string[];
  steps: Step[];
}

export interface Tree {
  id: string;
  name: string;
  dir: Direction;
  skills: Skill[];
}

export interface GoalStep {
  id: string;
  text: string;
  month: number | null; // 1 = January
  done: boolean;
}

export interface Goal {
  id: string;
  year: number;
  title: string;
  why: string;
  color: string;
  steps: GoalStep[];
}

export interface FocusSession {
  id: string;
  date: string;
  minutes: number;
}

export type Currency = 'USD' | 'EUR';

export type Stage = 'todo' | 'doing' | 'done';

// `stage` tells what the column means on the board of all projects.
export interface BoardColumn {
  id: string;
  name: string;
  stage: Stage;
}

export interface Project {
  id: string;
  name: string;
  client: string;
  color: string;
  rate: number | null; // per hour, in cents
  currency: Currency;
  archived: boolean;
  columns?: BoardColumn[]; // own board columns, the “done” one is last
}

export interface TimeEntry {
  id: string;
  project: string | null;
  task?: string;
  note: string;
  date: string; // local day of the start
  start: number; // milliseconds since the epoch
  end: number | null; // null: still running
  invoice?: string; // the invoice this time went into
}

export interface InvoiceLine {
  id: string;
  title: string;
  quantity: number;
  unit: 'h' | 'pcs';
  price: number; // in cents
}

export interface Invoice {
  id: string;
  number: string;
  date: string;
  due: string | null;
  from: string;
  to: string;
  currency: Currency;
  lines: InvoiceLine[];
  note: string;
  paid: boolean;
}

// An event to count the days to
export interface Countdown {
  id: string;
  title: string;
  date: string;
  time: string | null; // HH:MM
  link?: { kind: 'goal' | 'project' | 'tree'; id: string }; // what to be ready with
  days: number[]; // weekdays to prepare on, 1 = Monday
  pinned?: boolean; // the one Today shows, or else the nearest
  done?: boolean;
}

export interface Planner {
  example: boolean; // made-up data, see example.ts
  workoutGoal: number; // workouts per week
  countdowns: Countdown[];
  priorities: Record<string, string[]>; // Monday → ids of up to three tasks
  notes: Record<string, string>; // day → a short note
  tasks: Task[];
  repeats: Repeat[];
  habits: Habit[];
  marks: Record<string, Record<string, number>>; // day → habit → amount
  weights: Record<string, number>;
  workouts: Workout[];
  trees: Tree[];
  goals: Goal[];
  focus: FocusSession[];
  projects: Project[];
  time: TimeEntry[];
  invoices: Invoice[];
}
