import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { lostLinks, plannerError } from '../data/check.ts';
import { eventsBetween } from '../data/history.ts';
import { applyRows, rowsBetween } from '../data/rows.ts';
import { removeTask, saveTask, toggleTask } from '../planner.ts';
import { findTask, repeatTask } from '../tasks/repeats.ts';
import { placeTask } from '../tasks/schedule.ts';
import {
  draftsOf,
  finishWorkout,
  removeWorkout,
  taskOpenedWithout,
  unlinkTask,
  workoutsInWeek,
} from './gym.ts';
import { itemOf } from './sets.ts';
import { findSkill } from './skills.ts';
import {
  isTemplateLost,
  missedTrainings,
  nextTraining,
  startPlanned,
  tasksToClose,
  trainingsOn,
} from './training.ts';
import type { Planner, Task, Workout, WorkoutTemplate } from '../types.ts';

const TUESDAY = '2026-12-22';
const WEDNESDAY = '2026-12-23';
const THURSDAY = '2026-12-24';
const NOW = 1_766_000_000_000;
let count = 0;
const newId = () => `own-id-${++count}`;

const empty = cleanStart(examplePlanner(TUESDAY), TUESDAY);
const template: WorkoutTemplate = {
  id: 'own-upper',
  name: 'Upper body',
  items: [
    {
      id: 'i',
      exerciseId: 'dips',
      exercise: 'Dips',
      sets: [{ id: 's', reps: 8, loadKg: null }],
    },
  ],
};
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id: `own-${id}`,
  title: id,
  date: TUESDAY,
  time: '19:00',
  dir: 'gym',
  done: false,
  training: {},
  ...extra,
});
const planOf = (...tasks: Task[]): Planner => ({
  ...empty,
  tasks,
  workoutTemplates: [template],
});
const start = (
  plan: Planner,
  id: string,
  day: string,
  instead?: string | null,
) => startPlanned(plan, id, newId(), day, NOW, newId, instead);
const withSets = (plan: Planner, exercise = 'Dips', reps = 8): Workout => {
  const [draft] = draftsOf(plan);
  if (!draft) throw new Error('nothing was started');
  return { ...draft, items: [itemOf('x', exercise, [reps])] };
};
const finish = (plan: Planner, exercise?: string, reps?: number) =>
  finishWorkout(plan, withSets(plan, exercise, reps));
const isDone = (plan: Planner, id: string) =>
  plan.tasks.find((one) => one.id === `own-${id}`)?.done;

describe('the next workout', () => {
  it('follows its task to another day', () => {
    const plan = planOf(
      task('Upper'),
      task('Buy a pass', { training: undefined }),
    );
    expect(nextTraining(plan, TUESDAY)?.day).toBe(TUESDAY);
    const moved = placeTask(plan, 'own-Upper', {
      date: WEDNESDAY,
      time: '18:00',
    });
    expect(nextTraining(moved, TUESDAY)).toMatchObject({
      day: WEDNESDAY,
      task: { id: 'own-Upper', time: '18:00', training: {} },
    });
    expect(trainingsOn(moved, TUESDAY)).toEqual([]);
  });

  it('looks past the end of the week and takes the whole week last', () => {
    const later = task('Later', { date: '2026-12-29' });
    const week = task('Week', { date: null, time: null, week: '2026-12-21' });
    expect(nextTraining(planOf(later), TUESDAY)?.day).toBe('2026-12-29');
    expect(nextTraining(planOf(later, week), TUESDAY)).toMatchObject({
      day: null,
      task: { id: 'own-Week' },
    });
    const friday = task('Friday', { date: '2026-12-25' });
    expect(nextTraining(planOf(week, friday), TUESDAY)?.day).toBe('2026-12-25');
    expect(
      nextTraining(planOf(task('Far', { date: '2027-03-01' })), TUESDAY),
    ).toBeNull();
  });

  it('is missed once its day is over, and then it is no result', () => {
    const plan = planOf(task('Upper'));
    expect(missedTrainings(plan, TUESDAY)).toEqual([]);
    expect(missedTrainings(plan, THURSDAY)).toEqual(plan.tasks);
    expect(nextTraining(plan, THURSDAY)).toBeNull();
    expect(workoutsInWeek(plan, THURSDAY)).toBe(0);
  });

  it('is an occurrence of a repeat, and only that one is closed', () => {
    const plan = repeatTask(
      planOf(),
      task('Upper', { training: { template: template.id } }),
      { unit: 'week', every: 1, days: [2, 4] },
      null,
      'own-r',
    );
    const next = nextTraining(plan, TUESDAY);
    expect(next?.task).toMatchObject({
      id: `own-r@${TUESDAY}`,
      training: { template: template.id },
    });
    const started = start(plan, `own-r@${TUESDAY}`, TUESDAY);
    expect(nextTraining(started, TUESDAY)?.day).toBe(THURSDAY);
    const done = finish(started);
    expect(done.tasks).toMatchObject([{ id: `own-r@${TUESDAY}`, done: true }]);
    expect(findTask(done, `own-r@${THURSDAY}`)?.done).toBe(false);
  });

  it('keeps the link when the repeat changes under a workout', () => {
    const weekly = { unit: 'week' as const, every: 1, days: [2] };
    const plan = repeatTask(planOf(), task('Upper'), weekly, null, 'own-r');
    const started = start(plan, `own-r@${TUESDAY}`, TUESDAY);
    const [occurrence] = [findTask(started, `own-r@${TUESDAY}`)];
    if (!occurrence) throw new Error('no occurrence');
    const next = repeatTask(
      started,
      occurrence,
      { ...weekly, every: 2 },
      null,
      'own-q',
    );
    expect(draftsOf(next)[0]?.taskId).toBe(`own-q@${TUESDAY}`);
    expect(findTask(next, `own-q@${TUESDAY}`)).toBeDefined();
  });
});

describe('the start', () => {
  it('goes by the template on the real day and leaves the plan alone', () => {
    const plan = planOf(task('Upper', { training: { template: template.id } }));
    const started = start(plan, 'own-Upper', WEDNESDAY);
    expect(draftsOf(started)).toMatchObject([
      {
        date: WEDNESDAY,
        name: 'Upper body',
        taskId: 'own-Upper',
        template: { id: template.id },
        clock: { startedAt: NOW },
        items: [{ sets: [{ reps: null, target: { reps: 8 } }] }],
      },
    ]);
    expect(started.tasks).toBe(plan.tasks);
    // Again, while it goes on
    expect(start(started, 'own-Upper', WEDNESDAY)).toBe(started);
    expect(nextTraining(started, TUESDAY)).toBeNull();
    // A move of the plan does not move what was done.
    const done = placeTask(finish(started), 'own-Upper', {
      date: '2026-12-30',
      time: null,
    });
    expect(done.workouts.at(-1)?.date).toBe(WEDNESDAY);
  });

  it('takes another template or none for a deleted one', () => {
    const lost = task('Upper', { training: { template: 'own-gone' } });
    const plan = planOf(lost);
    expect(isTemplateLost(plan, lost)).toBe(true);
    expect(lostLinks(plan)).toBe(1);
    const other = start(plan, lost.id, TUESDAY, template.id);
    expect(draftsOf(other)[0]?.template?.id).toBe(template.id);
    const none = start(plan, lost.id, TUESDAY, null);
    expect(draftsOf(none)[0]).toMatchObject({ name: 'Upper', taskId: lost.id });
    expect(draftsOf(none)[0]).not.toHaveProperty('template');
  });
});

describe('the finish', () => {
  it('closes only the task of the workout, once', () => {
    const plan = planOf(
      task('Upper'),
      task('Evening'),
      task('Buy a pass', { training: undefined }),
    );
    const started = start(plan, 'own-Upper', TUESDAY);
    const draft = withSets(started, 'Dips', 3); // too few for a skill step
    const done = finishWorkout(started, draft);
    expect(done.tasks.map((one) => one.done)).toEqual([true, false, false]);
    expect(finishWorkout(done, draft)).toBe(done);
    expect(eventsBetween(started, done).map(({ kind }) => kind)).toEqual([
      'status',
      'workout',
    ]);
    expect(plannerError(done)).toBeNull();
    expect(lostLinks(done)).toBe(0);
    expect(applyRows(started, rowsBetween(started, done))).toEqual(done);
  });

  it('leaves the choice of an older task to the user', () => {
    const plan = planOf(
      task('Old', { training: undefined }),
      task('Dentist', { dir: 'life' }),
    );
    const draft = {
      ...withSets(start(planOf(task('x')), 'own-x', TUESDAY)),
      taskId: undefined,
    };
    expect(tasksToClose(plan, draft).map(({ id }) => id)).toEqual(['own-Old']);
    expect(isDone(finishWorkout(plan, draft), 'Old')).toBe(false);
    expect(
      isDone(finishWorkout(plan, { ...draft, taskId: 'own-Old' }), 'Old'),
    ).toBe(true);
  });

  it('waits for ten pull-ups after six', () => {
    const step = { skill: 'pullups', step: 'pullups-1' };
    const started = start(
      planOf(task('Upper', { step })),
      'own-Upper',
      TUESDAY,
    );
    const six = finish(started, 'Pull-ups', 6);
    expect(isDone(six, 'Upper')).toBe(false);
    expect(findSkill(six, 'pullups')?.steps[1]?.done).toBe(false);
    // It took place, so it is neither missed nor offered again until it is moved.
    expect(nextTraining(six, TUESDAY)).toBeNull();
    expect(missedTrainings(six, THURSDAY)).toEqual([]);
    const again = placeTask(six, 'own-Upper', { date: THURSDAY, time: null });
    expect(nextTraining(again, TUESDAY)?.day).toBe(THURSDAY);

    const ten = finish(started, 'Pull-ups', 10);
    expect(isDone(ten, 'Upper')).toBe(true);
    const back = removeWorkout(ten, ten.workouts[0]?.id ?? '');
    expect(isDone(back, 'Upper')).toBe(false);
    expect(findSkill(back, 'pullups')?.steps[1]?.done).toBe(false);
  });

  it('closes a goal step the way the task does', () => {
    const goal = {
      ...{ id: 'own-g', year: 2027, title: 'g', why: '', color: '#000' },
      steps: [{ id: 'own-s', text: 's', month: null, done: false }],
    };
    const plan = {
      ...planOf(task('Upper', { goal: { goal: 'own-g', step: 'own-s' } })),
      goals: [goal],
    };
    const done = finish(start(plan, 'own-Upper', TUESDAY));
    expect(done.goals[0]?.steps[0]?.done).toBe(true);
    const back = removeWorkout(done, done.workouts[0]?.id ?? '');
    expect(back.goals[0]?.steps[0]?.done).toBe(false);
  });
});

describe('without the task or without the result', () => {
  const done = finish(start(planOf(task('Upper')), 'own-Upper', TUESDAY));
  const id = done.workouts[0]?.id ?? '';

  it('keeps the workout of a deleted task and unlinks it', () => {
    const started = start(planOf(task('Upper')), 'own-Upper', TUESDAY);
    const alone = finish(removeTask(started, 'own-Upper'));
    expect(alone.workouts).toMatchObject([{ done: true, taskId: 'own-Upper' }]);
    expect(lostLinks(alone)).toBe(1);
    const free = unlinkTask(alone, alone.workouts[0]?.id ?? '');
    expect(free.workouts[0]).not.toHaveProperty('taskId');
    expect(lostLinks(free)).toBe(0);
  });

  it('opens the task that only this workout has closed', () => {
    expect(taskOpenedWithout(done, id)?.id).toBe('own-Upper');
    const back = removeWorkout(done, id);
    expect(isDone(back, 'Upper')).toBe(false);
    expect(back.tasks[0]).not.toHaveProperty('doneBy');
  });

  it('leaves a task alone after a change by hand', () => {
    const closed = [
      toggleTask(toggleTask(done, 'own-Upper'), 'own-Upper'),
      placeTask(done, 'own-Upper', { date: WEDNESDAY, time: null }),
      // Closed by hand before the finish
      finish(
        toggleTask(
          start(planOf(task('Upper')), 'own-Upper', TUESDAY),
          'own-Upper',
        ),
      ),
    ];
    for (const plan of closed) {
      const workout = plan.workouts[0]?.id ?? '';
      expect(taskOpenedWithout(plan, workout)).toBeUndefined();
      expect(isDone(removeWorkout(plan, workout), 'Upper')).toBe(true);
    }
  });

  it('leaves it done while another workout confirms it', () => {
    const [first] = done.workouts;
    if (!first) throw new Error('no workout');
    const two = { ...done, workouts: [first, { ...first, id: 'own-two' }] };
    expect(isDone(removeWorkout(two, id), 'Upper')).toBe(true);
  });

  it('knows nothing about tasks closed before this version', () => {
    const old = saveTask(done, { ...task('Upper'), done: true });
    expect(taskOpenedWithout(old, id)).toBeUndefined();
  });
});
