import type { IconName } from '@/shared/ui/index.ts';
import type { StepLink } from './tasks/steps.ts';

export type Direction = 'alg' | 'front' | 'python' | 'gym' | 'life';

// The latest moment to finish by. It is not the day the task is planned for.
export interface Deadline {
  date: string;
  time: string | null; // HH:MM, null: by the end of the day
}

// The task is a workout to do. Not every task of the gym is one: “buy a pass” is not.
export interface Training {
  template?: string; // what to do it by, it may be deleted before the start
}

export interface Task {
  id: string;
  title: string;
  date: string | null;
  time: string | null; // HH:MM
  night?: boolean; // the time is after midnight, on the date that follows `date`
  minutes?: number; // how long it takes, an hour if not set
  dir: Direction;
  done: boolean;
  main?: boolean; // the main task of the day
  step?: { skill: string; step: string }; // the skill step this task closes
  goal?: { goal: string; step: string }; // the goal step this task closes
  prepares?: string; // the milestone this task gets ready for, it closes nothing
  project?: string;
  doing?: boolean; // in progress on the board
  column?: string; // the board column of its project
  week?: string; // Monday of the week to do it in, only without a date
  someday?: boolean; // put off, only without a date and a week
  due?: Deadline;
  created?: string; // the day it was written down, older tasks do not know it
  origin?: Origin;
  training?: Training;
  doneBy?: string; // the workout that closed it. Any change by hand takes it away.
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
  task: Pick<
    Task,
    'title' | 'time' | 'night' | 'minutes' | 'dir' | 'project' | 'training'
  >;
}

// An event stands where it is until it is edited, a block keeps time for something,
// a reminder is a moment and takes no time.
export type EventKind = 'event' | 'block' | 'reminder';

export interface CalendarEvent {
  id: string;
  kind: EventKind;
  title: string;
  date: string; // the real date, whenever the day of the plan ends
  time: string; // HH:MM
  end: { date: string; time: string } | null; // null: a reminder
  dir: Direction;
  project?: string;
  origin?: Origin;
}

/* Templates of days and weeks */

// What of a template a task or an event was made from. A template used again finds
// its entries by this and leaves alone what was changed by hand since.
export interface Origin {
  template: string;
  item: string; // of a day, or a result of a week
  day: string; // the day of the plan, or the Monday of the week
  at: number | null; // where it was put, in minutes from midnight. null: no hour
  minutes: number;
  byHand?: boolean; // the place or the length was chosen by the user, not by the rule
}

// When an item of a template takes place
export type TemplateWhen =
  | { kind: 'clock'; time: string } // HH:MM
  | { kind: 'start'; after: number } // minutes from the start of the day
  | { kind: 'previous'; after: number } // minutes from the end of the item before
  | { kind: 'free' }; // wherever there is room

export interface TemplateItem {
  id: string;
  kind: 'task' | EventKind;
  title: string;
  minutes: number; // 0 for a reminder
  dir: Direction;
  project?: string;
  when: TemplateWhen;
  optional?: boolean; // left out if there is no room
  main?: boolean; // the main task of the day, if there is none yet
  from?: string; // HH:MM, not before it
  to?: string; // over by then
  pause?: number; // minutes to keep after what stands before it
  split?: boolean; // may be done in parts
  repeat?: string; // a repeating task brings it: the item itself makes nothing
}

export interface DayTemplate {
  id: string;
  kind: 'day';
  name: string;
  items: TemplateItem[];
  archived?: boolean;
}

export interface WeekTemplate {
  id: string;
  kind: 'week';
  name: string;
  days: (string | null)[]; // seven templates of days from Monday on, null: none
  results: { id: string; title: string }[]; // tasks for the week without a day
  archived?: boolean;
}

export type Template = DayTemplate | WeekTemplate;

// How a day was started, to start it again the same way
export interface DayStart {
  template: string;
  start: number; // minutes from midnight
  until: number;
  off: string[]; // items that were left out
}

// Where a habit gets its days from: marks made by hand, or a journal
export type HabitSource = 'manual' | 'gym' | 'weight' | 'nutrition';

export interface HabitRule {
  from: string; // the first day it holds on, until the next rule
  days: number[]; // 1 = Monday. Empty with a goal of the week
  perWeek?: number; // any so many days of a week in place of the set ones
  target: number; // for a day, 1 = plain checkbox. With a journal always 1
  unit: string | null;
  source: HabitSource;
}

export interface HabitBreak {
  kind: 'pause' | 'archive';
  from: string;
  to: string | null; // the last day, inclusive. null: archived until it is restored
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  rules: HabitRule[]; // never empty, the oldest first. The habit begins with the first one
  breaks?: HabitBreak[];
  // Monday → the goal agreed for a week with fewer free days than the usual goal
  weekGoals?: Record<string, number>;
  remind?: string; // HH:MM on its days, while it is not done
  suggest?: 'gym'; // workouts used to mark it by its name. The user has not answered yet
}

// What a template aims at with a set, null: nothing is said
export interface SetTarget {
  reps: number | null;
  loadKg: number | null;
}

export interface WorkoutSet {
  id: string;
  reps: number | null; // null: not filled in yet
  // The weight as it was entered. The weight of the body or of a second dumbbell is
  // not added. null: not written down, while 0 is an answer.
  loadKg: number | null;
  completed: boolean; // needs reps
  target?: SetTarget; // only a hint, it counts nowhere
}

export type Muscle =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'legs'
  | 'core'
  | 'cardio'
  | 'full';

export interface ExerciseDefinition {
  id: string;
  name: string;
  aliases: string[]; // other names of the same exercise, the former ones too
  muscle: Muscle | null; // the main group, null: not said
  equipment?: string;
  measure: 'reps'; // what a set is counted in, with a weight or without
  archived?: boolean; // not offered any more
}

export interface WorkoutItem {
  id: string;
  exerciseId: string; // see growth/catalogue.ts
  exercise: string; // the name it had when it was added
  sets: WorkoutSet[];
  // Imported, and nobody has said yet what the weights mean: the weight of the body
  // may be in them. They are shown and not compared.
  loadUnclear?: boolean;
  groupId?: string; // the same in the exercises of one superset, only in this workout
}

export interface Workout {
  id: string;
  date: string;
  name: string;
  done: boolean;
  items: WorkoutItem[];
  minutes?: number; // how long it took, not set: nobody measured it
  // Only of an unfinished one that was started now, not written down later
  clock?: WorkoutClock;
  rest?: WorkoutRest;
  source?: WorkoutSource;
  // The template it was started from, under the name of that moment. The template may
  // be changed or deleted later.
  template?: { id: string; name: string };
  // The task it was planned as, an occurrence of a repeat too. The task may be deleted
  // later, and its day says nothing about the day of the workout.
  taskId?: string;
}

/* Templates of workouts. Those of days and weeks are above. */

export type WorkoutCategory =
  | 'push'
  | 'pull'
  | 'legs'
  | 'upper'
  | 'lower'
  | 'full';

export interface WorkoutTemplateItem {
  id: string;
  exerciseId: string;
  exercise: string; // the name it had when it was added
  sets: (SetTarget & { id: string })[];
  groupId?: string; // a superset, as in a workout
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  category?: WorkoutCategory;
  items: WorkoutTemplateItem[];
  archived?: boolean;
}

// Milliseconds, the moments since the epoch. See growth/session.ts
export interface WorkoutClock {
  startedAt: number;
  pausedMs: number; // all the pauses that are over
  pausedAt?: number; // the pause that lasts
}

// The rest after a set
export interface WorkoutRest {
  set: string;
  endsAt: number; // if there is no pause until then
}

// Where an imported workout came from. A correction leaves it as it is, so the same
// file does not bring the workout again.
export interface WorkoutSource {
  key: string; // made of what the file said, see imports/read.ts
  batch: string; // the import that added it
}

// What one import has added, to take it back
export interface GymImport {
  id: string;
  at: number; // milliseconds since the epoch
  workouts: string[];
  weights: Record<string, { was: number | null; now: number }>; // by the day
  exercises: string[]; // those that were not in the catalogue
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

// How well something was known, marked by the user
export type Grade = 'yes' | 'partly' | 'no';

// What was done of a lesson of the Python course, see growth/courseProgress.ts
export interface Lesson {
  id: string; // of its step in the roadmap
  theory?: string; // the day it was done
  practice?: string;
  reviews?: { day: string; grade: Grade }[]; // one a day at most
}

// A try at the 60 questions of the course
export interface Interview {
  id: string;
  date: string;
  answers: Record<string, Grade>; // by the number of the question
  finished?: string; // the day, not set: it goes on
}

export interface GoalStep {
  id: string;
  text: string;
  month: number | null; // 1 = January
  done: boolean;
  optional?: boolean; // does not count towards the goal
}

// A result to check on a day. The day itself completes nothing.
export interface Milestone {
  id: string;
  title: string;
  date: string;
  criterion: string; // how to tell that it is reached
  steps: string[]; // “owner/step”: steps of the goal and of its skills
  moved?: string[]; // the dates it had before, the first one is the original
  completed?: string; // the day it was reached
}

// Something counted by hand: books read, a value measured
export interface GoalRecord {
  id: string;
  date: string;
  value: number;
}

// What a goal is counted by. There is always one way, a checklist if not set.
export type GoalProgress =
  | { kind: 'checklist' } // the steps of the goal itself
  | { kind: 'roadmap' } // the steps of its skills
  | { kind: 'numeric'; target: number; unit: string } // the sum of the records
  | {
      kind: 'frequency';
      source: 'workouts' | 'focus' | 'habit';
      habit?: string;
      count: 'events' | 'days';
      target: number;
      from: string;
      to: string | null; // the last day, inclusive
    }
  | {
      kind: 'duration';
      source: 'linked' | 'focus'; // time of its tasks and projects, or of focus
      minutes: number;
      from: string;
      to: string | null;
    }
  | {
      kind: 'value'; // from the start to the target, up or down
      source: 'records' | 'weight'; // the last one of them, weight in kilograms
      start: number;
      target: number;
      unit: string;
    }
  | { kind: 'milestone' }; // a single result, confirmed or not

export interface Goal {
  id: string;
  year: number;
  title: string;
  why: string;
  color: string;
  steps: GoalStep[];
  due?: string; // the target date
  progress?: GoalProgress;
  records?: GoalRecord[];
  skills?: string[]; // skills it needs, one may serve several goals
  projects?: string[];
  milestones?: Milestone[];
  paused?: boolean;
  // `share` is how far it was: what it is counted by may change later.
  completed?: { date: string; result: string; share: number };
}

export interface FocusSession {
  id: string;
  date: string;
  minutes: number; // without the pauses
  task?: string;
  // From the first start to the end, milliseconds since the epoch. Older sessions
  // do not know it. The tracked time it falls into is found by these, so editing
  // an entry breaks no link.
  start?: number;
  end?: number;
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
  line?: string; // the line of that invoice. Older invoices do not say it
}

export interface InvoiceLine {
  id: string;
  title: string;
  quantity: number;
  unit: 'h' | 'pcs';
  price: number; // in cents
  // Tracked time, exact, while the quantity is it in hours rounded to hundredths. Not
  // there: the quantity was typed, or the invoice is older, and its amounts stay.
  minutes?: number;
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

/* The review of a week */

// A task as it stood when the review of its week began
export interface ReviewTask {
  id: string;
  title: string; // the task itself may be deleted later
  date: string | null; // null: for the whole week
  done: boolean;
  moved?: boolean; // planned for the week, but had left it by then
}

// Days of one habit in a week
export interface HabitResult {
  id: string;
  name: string; // the habit itself may be deleted later
  done: number;
  total: number;
  weekly?: boolean; // out of a goal of the week, not out of set days
}

export interface WeekResult {
  tasks: { done: number; total: number };
  // Of set days, one done in part adds its share
  habits: { done: number; total: number };
  weekly?: { done: number; total: number }; // days out of goals of the week
  each?: HabitResult[]; // not set in older reviews, like the one above
  focus: number; // minutes
  workouts: { done: number; total: number }; // days, out of the goal of the week
  steps: number | null; // steps of goals, null: not known
  partial?: boolean; // the history of changes does not cover the whole week
}

export type ReviewTarget =
  | 'next' // the next week, without a day
  | 'day'
  | 'inbox'
  | 'someday'
  | 'done'
  | 'skip' // drop this occurrence of a repeating task
  | 'leave';

export interface ReviewChoice {
  to: ReviewTarget;
  date?: string; // the chosen day
  seen: string; // where the task was at that moment, see placeOf()
}

// Something else to do in the next week: a task or a step
export interface ReviewPlan {
  id: string; // of the task, or of the one to be made for the step
  link?: StepLink;
  date?: string | null; // null: the whole week, not set: as it is planned now
}

export interface ReviewItem {
  title: string;
  date?: string; // the day it went to, not set: the whole week
}

// What a finished review did
export interface ReviewOutcome {
  moved: ReviewItem[];
  added: ReviewItem[];
  inbox: ReviewItem[];
  someday: ReviewItem[];
  done: ReviewItem[];
  closed: ReviewItem[]; // done elsewhere after the review began
  skipped: ReviewItem[];
  left: ReviewItem[];
  pinned: ReviewItem[];
  milestones: ReviewItem[]; // moved to another date
}

export type ReviewStep = 'results' | 'sort' | 'next' | 'finish';

// The plan of a week and what it came to are put aside at the start, so moving
// tasks later does not make the week look better. Until the end it is a draft
// that changes nothing in the plan.
export interface Review {
  id: string; // Monday of the week
  at: number; // when the week was counted, milliseconds since the epoch
  step: ReviewStep;
  tasks: ReviewTask[];
  result: WeekResult;
  before: WeekResult; // of the week before
  steps: string[]; // “owner/step”: steps of goals done in the week
  choices: Record<string, ReviewChoice>; // by the id of a task
  plans: ReviewPlan[];
  top?: string[]; // the top three of the next week, not set: as it is
  milestones: Record<string, string>; // new dates by the id of a milestone
  helped: string;
  change: string;
  finished?: { at: number; next: string; outcome: ReviewOutcome };
}

/* Food */

// What the label says. Calories are taken from it and not worked out from the rest.
export interface Nutrients {
  kcal: number;
  protein: number; // grams, like the next two
  fat: number;
  carbs: number;
}

// A product of the catalogue
export interface Ingredient {
  id: string;
  name: string;
  per100: Nutrients; // in 100 g
  archived?: boolean; // not offered any more
}

// A recipe of a few products. Meals are not put into each other.
export interface Meal {
  id: string;
  name: string;
  servings: number; // how many the whole recipe makes, 2.5 too
  items: MealItem[]; // each product once
  archived?: boolean; // not offered any more
}
export interface MealItem {
  ingredientId: string;
  grams: number; // in the whole recipe
}

// Something written down as eaten on a day. The names and the labels are those of that
// moment: a later change of the product or of the recipe does not touch them.
export type FoodLog = IngredientLog | MealLog;

export interface IngredientLog {
  id: string;
  kind: 'ingredient';
  day: string;
  time?: string; // HH:MM, not set: nobody said when
  grams: number;
  ingredientId?: string;
  name: string;
  per100: Nutrients;
}

// What was eaten is always the mass in one serving times the servings.
export interface MealLog {
  id: string;
  kind: 'meal';
  day: string;
  time?: string;
  servings: number;
  mealId?: string;
  name: string;
  parts: FoodPart[];
}
export interface FoodPart {
  ingredientId: string;
  name: string;
  per100: Nutrients;
  grams: number; // in one serving
}

// What the user wants a day to come to. Null: no target.
export type FoodTargets = { [K in keyof Nutrients]: number | null };

export interface Planner {
  example: boolean; // made-up data, see example.ts
  workoutGoal: number; // workouts per week
  countdowns: Countdown[];
  priorities: Record<string, string[]>; // Monday → ids of up to three tasks
  notes: Record<string, string>; // day → a short note
  tasks: Task[];
  events: CalendarEvent[];
  repeats: Repeat[];
  habits: Habit[];
  marks: Record<string, Record<string, number>>; // day → habit → amount, by hand only
  habitDays: Record<string, Record<string, boolean>>; // day → habit planned for it
  weights: Record<string, number>;
  workouts: Workout[];
  exercises: ExerciseDefinition[]; // the user's own, and changes of the built-in ones
  trees: Tree[];
  goals: Goal[];
  lessons: Lesson[];
  interviews: Interview[];
  focus: FocusSession[];
  projects: Project[];
  time: TimeEntry[];
  invoices: Invoice[];
  reviews: Review[];
  templates: Template[]; // of days and weeks
  workoutTemplates: WorkoutTemplate[];
  dayStarts: Record<string, DayStart>;
  imports: GymImport[];
  ingredients: Ingredient[]; // products: the user's own, and changes of the base ones
  meals: Meal[]; // the same
  foodLogs: FoodLog[]; // the last one written down goes last
  foodTargets: Record<string, FoodTargets>; // by the first day they hold on
}
