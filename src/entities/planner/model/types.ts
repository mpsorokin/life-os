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
}
