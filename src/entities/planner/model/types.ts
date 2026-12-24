import type { IconName } from '@/shared/ui/index.ts';

export type Direction = 'alg' | 'front' | 'gym' | 'life';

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

export type Currency = 'RUB' | 'EUR' | 'USD';

export interface Project {
  id: string;
  name: string;
  client: string;
  color: string;
  rate: number | null; // per hour, in cents
  currency: Currency;
  archived: boolean;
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
  unit: 'ч' | 'шт';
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

export interface Planner {
  example: boolean; // made-up data from the prototype
  workoutGoal: number; // workouts per week
  interview: string | null;
  tasks: Task[];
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
