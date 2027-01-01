import { useState } from 'react';
import { notificationStore } from '@/entities/account/index.ts';
import {
  ColorPicker,
  answered,
  removeHabit,
  ruleStarts,
  saveHabit,
  setWeekGoals,
  shortWeeks,
  tidyRule,
  useEditor,
  usePlanner,
  withRule,
  type Habit,
  type HabitRule,
  type HabitSource,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  counted,
  isDay,
  isSame,
  longDate,
  mondayOf,
  useStoredValue,
  useToday,
} from '@/shared/lib/index.ts';
import {
  Dialog,
  FormActions,
  Segment,
  WeekdayPicker,
} from '@/shared/ui/index.ts';
import { closeDialog, type HabitDraft } from '../model/dialogs.ts';
import { ruleWords, SOURCES } from '../model/words.ts';
import { agreedGoals, type Goals } from '../model/weekGoals.ts';
import WeekGoals from './WeekGoals.tsx';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const COUNTS = EVERY_DAY.map((n) => [n, String(n)] as const);
const SOURCE_IDS = Object.keys(SOURCES) as HabitSource[];

interface Props {
  draft: HabitDraft;
  dark: boolean;
}

function HabitForm({ draft, dark }: Props) {
  const reminders = useStoredValue(notificationStore);
  const today = useToday();
  const planner = usePlanner(today);
  const [rule, setRule] = useState(draft.rule);
  const [target, setTarget] = useState(String(draft.rule.target));
  const [isNow, setNow] = useState<boolean | null>(null); // null: as usual
  const [goals, setGoals] = useState<Goals>({});
  const isNew = draft.id === undefined;
  const isWeekly = rule.perWeek !== undefined;
  const count = Math.min(99, Math.max(1, Math.round(Number(target)) || 1));

  const next: HabitRule = tidyRule({
    ...rule,
    target: count,
    unit: count > 1 ? rule.unit?.trim() || null : null,
  });
  const hasChanged = isNew || !isSame(next, tidyRule(draft.rule));

  // On what is stored now: the habit may have been paused meanwhile.
  const savedAs = (
    { rule: _, ...value }: HabitDraft,
    id: string,
    plan: Planner,
  ): Habit => {
    const known = plan.habits.find((habit) => habit.id === id);
    const name = value.name.trim();
    const { color, remind } = value;
    if (!known) return { ...value, id, name, rules: [next] };
    const habit = { ...known, name, color, remind };
    if (!hasChanged) return habit;
    const starts = ruleStarts(known, next.perWeek, today);
    const from = (isNow ?? !starts.weekly) ? starts.now : starts.next;
    const changed = withRule(habit, { ...next, from });
    return next.source === 'manual' ? changed : answered(changed);
  };
  const weeksOf = (habit: Habit) => {
    const from = mondayOf(habit.rules.at(-1)?.from ?? today);
    return hasChanged && habit.rules.at(-1)?.perWeek !== undefined
      ? shortWeeks(planner, habit, today).filter(({ monday }) => monday >= from)
      : [];
  };

  const editor = useEditor(draft, {
    isReady: ({ name }) =>
      name.trim() !== '' &&
      (isWeekly || rule.days.length > 0) &&
      isDay(rule.from),
    save: (value, id) => (plan) => {
      const habit = savedAs(value, id, plan);
      return saveHabit(
        plan,
        setWeekGoals(habit, agreedGoals(weeksOf(habit), goals)),
      );
    },
    remove: (id) => (plan) => removeHabit(plan, id),
    removed: `Habit “${draft.name}” deleted`,
    onClose: closeDialog,
  });
  const { value: habit, patch } = editor;
  const change = (part: Partial<HabitRule>) => setRule({ ...rule, ...part });

  const known = planner.habits.find(({ id }) => id === habit.id);
  const starts = known && ruleStarts(known, next.perWeek, today);
  const preview = isDay(rule.from)
    ? savedAs(habit, habit.id ?? '', planner)
    : undefined;
  const from = preview?.rules.at(-1)?.from;
  const gymGoal = Math.min(7, Math.max(1, planner.workoutGoal));

  return (
    <form onSubmit={editor.submit}>
      <label>
        Name
        <input
          autoFocus
          value={habit.name}
          placeholder="For example, stretching"
          onChange={(event) => patch({ name: event.target.value })}
        />
      </label>
      <label>
        Source
        <select
          value={rule.source}
          onChange={({ target: { value } }) =>
            change({ source: value as HabitSource })
          }
        >
          {SOURCE_IDS.map((id) => (
            <option key={id} value={id}>
              {SOURCES[id].name}
            </option>
          ))}
        </select>
        {rule.source !== 'manual' && (
          <span>
            The day is marked by itself, and a mark by hand is still possible.
          </span>
        )}
      </label>
      {rule.source === 'manual' && (
        <div className="form-pair">
          <label>
            Times a day
            <input
              type="number"
              min="1"
              max="99"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            />
          </label>
          <label>
            Of what
            <input
              value={rule.unit ?? ''}
              disabled={count < 2}
              placeholder="glasses"
              onChange={(event) => change({ unit: event.target.value })}
            />
          </label>
        </div>
      )}
      <fieldset>
        <legend>Schedule</legend>
        <Segment
          options={[
            ['days', 'Specific days'],
            ['week', 'Any N days a week'],
          ]}
          value={isWeekly ? 'week' : 'days'}
          onChange={(kind) =>
            change(
              kind === 'week'
                ? { perWeek: rule.perWeek ?? 3 }
                : {
                    perWeek: undefined,
                    days: rule.days.length > 0 ? rule.days : EVERY_DAY,
                  },
            )
          }
        />
      </fieldset>
      {isWeekly ? (
        <fieldset>
          <legend>How many days a week</legend>
          <Segment
            options={COUNTS}
            value={rule.perWeek}
            onChange={(perWeek) => change({ perWeek })}
          />
        </fieldset>
      ) : (
        <fieldset>
          <legend>Days</legend>
          <WeekdayPicker
            label="Days"
            days={rule.days}
            onChange={(days) => change({ days })}
          />
        </fieldset>
      )}
      {rule.source === 'gym' && isWeekly && rule.perWeek !== gymGoal && (
        <div className="habit-gym-goal">
          <p className="muted">
            The goal in Gym is {counted(gymGoal, 'training day')} a week, here
            it is {rule.perWeek}. Each is changed on its own.
          </p>
          <button
            type="button"
            className="btn soft"
            onClick={() => change({ perWeek: gymGoal })}
          >
            Use Gym goal
          </button>
        </div>
      )}
      {isNew && (
        <label>
          Count from
          <input
            type="date"
            value={rule.from}
            onChange={({ target: { value } }) => change({ from: value })}
          />
        </label>
      )}
      {hasChanged && starts && starts.now !== starts.next && (
        <fieldset>
          <legend>The change holds from</legend>
          <Segment
            options={[
              ['now', starts.weekly ? 'This week' : 'Today'],
              ['next', 'Next Monday'],
            ]}
            value={(isNow ?? !starts.weekly) ? 'now' : 'next'}
            onChange={(when) => setNow(when === 'now')}
          />
        </fieldset>
      )}
      {preview && (
        <WeekGoals
          weeks={weeksOf(preview)}
          chosen={goals}
          onChange={setGoals}
        />
      )}
      {(isWeekly || rule.days.length > 0) && (
        <p className="habit-rule" role="status">
          {ruleWords(next)}
          {from && (hasChanged || from > today) && `. From ${longDate(from)}`}
          {hasChanged && !isNew && ', the days before it keep their rule'}.
        </p>
      )}
      <label>
        Remind at, if not done yet
        <input
          type="time"
          value={habit.remind ?? ''}
          onChange={(event) =>
            patch({ remind: event.target.value || undefined })
          }
        />
      </label>
      {habit.remind && !reminders.on && (
        <p className="muted">Reminders are off now: Settings, Notifications.</p>
      )}
      {habit.remind && reminders.on && !reminders.habits && (
        <p className="muted">
          Reminders of habits are off now: Settings, Notifications.
        </p>
      )}
      <ColorPicker
        nightHabit={dark}
        value={habit.color}
        onChange={(color) => patch({ color })}
      />
      <FormActions ready={editor.ready} onRemove={editor.remove} />
    </form>
  );
}

export default function HabitDialog(props: Props) {
  return (
    <Dialog
      title={props.draft.id ? 'Habit' : 'New habit'}
      onClose={closeDialog}
    >
      <HabitForm {...props} />
    </Dialog>
  );
}
