// Programs that come with the app. One becomes the user's own template when it is added,
// and nothing connects them after that.
import { counterpartOf } from './catalogue.ts';
import { saveWorkoutTemplate } from './workoutTemplates.ts';
import type { Planner, WorkoutCategory } from '../types.ts';

export interface ReadyProgram {
  name: string;
  category: WorkoutCategory;
  about: string;
  items: [exercise: string, sets: number, reps: number][]; // ids of the catalogue
}

export const READY_PROGRAMS: ReadyProgram[] = [
  {
    ...{ name: 'Push Day', category: 'push' },
    about: 'Chest, shoulders and triceps',
    items: [
      ['bench-press', 4, 8],
      ['dumbbell-shoulder-press', 4, 10],
      ['incline-dumbbell-press', 3, 10],
      ['lateral-raises', 3, 12],
      ['triceps-pushdown', 3, 12],
      ['dips', 3, 10],
    ],
  },
  {
    ...{ name: 'Pull Day', category: 'pull' },
    about: 'Back and biceps',
    items: [
      ['lat-pulldown', 4, 10],
      ['barbell-row', 4, 8],
      ['seated-cable-row', 3, 10],
      ['face-pulls', 3, 15],
      ['barbell-curl', 3, 10],
      ['hammer-curls', 3, 12],
    ],
  },
  {
    ...{ name: 'Leg Day', category: 'legs' },
    about: 'Legs and core',
    items: [
      ['leg-press', 4, 10],
      ['romanian-deadlift', 4, 8],
      ['leg-extension', 3, 12],
      ['leg-curl', 3, 12],
      ['calf-raises', 4, 15],
      ['crunch-machine', 3, 20],
    ],
  },
  {
    ...{ name: 'Upper Body', category: 'upper' },
    about: 'Everything above the waist in one workout',
    items: [
      ['bench-press', 4, 8],
      ['lat-pulldown', 4, 10],
      ['dumbbell-shoulder-press', 3, 10],
      ['seated-cable-row', 3, 10],
      ['barbell-curl', 3, 10],
      ['triceps-pushdown', 3, 12],
    ],
  },
  {
    ...{ name: '5x5 Workout A', category: 'full' },
    about: 'Squat, bench and row, in turn with B',
    items: [
      ['squats', 5, 5],
      ['bench-press', 5, 5],
      ['barbell-row', 5, 5],
    ],
  },
  {
    ...{ name: '5x5 Workout B', category: 'full' },
    about: 'Squat, press and deadlift, in turn with A',
    items: [
      ['squats', 5, 5],
      ['overhead-press', 5, 5],
      ['deadlift', 1, 5],
    ],
  },
];

// An exercise of the user's own with the same name takes the place of the built-in one,
// so its history goes on.
export const addReadyProgram = (
  planner: Planner,
  { name, category, items }: ReadyProgram,
  newId: () => string,
): Planner =>
  saveWorkoutTemplate(planner, {
    ...{ id: newId(), name, category },
    items: items.flatMap(([id, sets, reps]) => {
      const exercise = counterpartOf(planner, id);
      return exercise
        ? {
            id: newId(),
            exerciseId: exercise.id,
            exercise: exercise.name,
            sets: Array.from({ length: sets }, () => ({
              ...{ id: newId(), reps, loadKg: null },
            })),
          }
        : [];
    }),
  });
