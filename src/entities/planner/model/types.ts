import type { IconName } from '@/shared/ui/index.ts';

export type Direction = 'alg' | 'front' | 'gym' | 'life';

export interface Task {
  id: string;
  title: string;
  date: string | null;
  time: string | null; // ЧЧ:ММ
  dir: Direction;
  done: boolean;
  main?: boolean; // главное дело дня
  step?: { skill: string; step: string }; // шаг навыка, который закроет дело
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  days: number[]; // 1 = понедельник
  target: number; // 1 = галочка
  unit: string | null;
  since: string;
}

export interface Exercise {
  exercise: string;
  sets: (number | null)[]; // null — подход ещё не записан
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

export interface Planner {
  example: boolean; // вымышленные данные из прототипа
  workoutGoal: number; // тренировок в неделю
  interview: string | null;
  tasks: Task[];
  habits: Habit[];
  marks: Record<string, Record<string, number>>; // день → привычка → сколько
  weights: Record<string, number>;
  workouts: Workout[];
  trees: Tree[];
}
