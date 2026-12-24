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
  step?: { skill: string; index: number }; // шаг навыка, который закроет дело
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

export interface Workout {
  id: string;
  date: string;
  name: string;
  done: boolean;
  items: { exercise: string; sets: number[] }[];
}

export interface Skill {
  id: string;
  name: string;
  icon: IconName;
  note: string;
  requires: string[];
  steps: string[];
  doneInExample: boolean[];
}

export interface SkillTree {
  id: string;
  name: string;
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
  steps: Record<string, boolean[]>; // навык → сделанные шаги
}
