import {
  formatWeight,
  parseWeight,
  profileStore,
} from '@/entities/account/index.ts';
import {
  isArchived,
  type GoalProgress,
  type Planner,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';
import { KINDS } from '../model/labels.ts';
import { newProgress } from '../model/progressDraft.ts';
import NumberField from './NumberField.tsx';

interface Props {
  progress: GoalProgress;
  due: string | undefined;
  planner: Planner;
  today: string;
  onChange: (progress: GoalProgress) => void;
}

const COUNTS = [
  ['events', 'Every time'],
  ['days', 'Different days'],
] as const;

type Kind = GoalProgress['kind'];
const KIND_IDS = Object.keys(KINDS) as Kind[];

function PeriodFields(props: {
  from: string;
  to: string | null;
  onChange: (period: { from?: string; to?: string | null }) => void;
}) {
  return (
    <div className="form-pair">
      <label>
        Count from
        <input
          type="date"
          value={props.from}
          onChange={({ target }) => props.onChange({ from: target.value })}
        />
      </label>
      <label>
        To, if there is an end
        <input
          type="date"
          value={props.to ?? ''}
          onChange={({ target }) =>
            props.onChange({ to: target.value || null })
          }
        />
      </label>
    </div>
  );
}

// One way of counting and what it needs
export default function ProgressFields(props: Props) {
  const { progress, planner, onChange } = props;
  const { units } = useStoredValue(profileStore);
  return (
    <>
      <label>
        How progress is counted
        <select
          value={progress.kind}
          onChange={({ target }) =>
            onChange(newProgress(target.value as Kind, props.today, props.due))
          }
        >
          {KIND_IDS.map((kind) => (
            <option key={kind} value={kind}>
              {KINDS[kind].name}
            </option>
          ))}
        </select>
        <span className="goal-about">{KINDS[progress.kind].about}</span>
      </label>
      {progress.kind === 'numeric' && (
        <div className="form-pair">
          <NumberField
            label="How many"
            value={progress.target}
            onChange={(target) => onChange({ ...progress, target })}
          />
          <label>
            Of what
            <input
              placeholder="books"
              value={progress.unit}
              onChange={({ target }) =>
                onChange({ ...progress, unit: target.value })
              }
            />
          </label>
        </div>
      )}
      {progress.kind === 'frequency' && (
        <>
          <label>
            What is counted
            <select
              value={progress.habit ?? progress.source}
              onChange={({ target: { value } }) =>
                onChange(
                  value === 'workouts' || value === 'focus'
                    ? { ...progress, source: value, habit: undefined }
                    : { ...progress, source: 'habit', habit: value },
                )
              }
            >
              <option value="workouts">Finished workouts</option>
              <option value="focus">Focus sessions</option>
              {planner.habits.length > 0 && (
                <optgroup label="Habits">
                  {planner.habits
                    .filter(
                      (habit) =>
                        habit.id === progress.habit ||
                        !isArchived(habit, props.today),
                    )
                    .map((habit) => (
                      <option key={habit.id} value={habit.id}>
                        {habit.name}
                        {isArchived(habit, props.today) && ' (archived)'}
                      </option>
                    ))}
                </optgroup>
              )}
              {progress.habit &&
                !planner.habits.some(({ id }) => id === progress.habit) && (
                  <option value={progress.habit}>A deleted habit</option>
                )}
            </select>
          </label>
          <fieldset>
            <legend>What counts as one</legend>
            <Segment
              options={COUNTS}
              value={progress.count}
              onChange={(count) => onChange({ ...progress, count })}
            />
          </fieldset>
          <NumberField
            label="How many"
            value={progress.target}
            onChange={(target) => onChange({ ...progress, target })}
          />
          <PeriodFields
            from={progress.from}
            to={progress.to}
            onChange={(period) => onChange({ ...progress, ...period })}
          />
        </>
      )}
      {progress.kind === 'duration' && (
        <>
          <label>
            Which time
            <select
              value={progress.source}
              onChange={({ target }) =>
                onChange({
                  ...progress,
                  source: target.value === 'focus' ? 'focus' : 'linked',
                })
              }
            >
              <option value="linked">
                Tracked on its tasks and related projects
              </option>
              <option value="focus">All focus sessions</option>
            </select>
          </label>
          <NumberField
            label="Hours"
            value={progress.minutes / 60}
            format={(hours) => String(Number(hours.toFixed(2)))}
            onChange={(hours) =>
              onChange({ ...progress, minutes: Math.round(hours * 60) })
            }
          />
          <PeriodFields
            from={progress.from}
            to={progress.to}
            onChange={(period) => onChange({ ...progress, ...period })}
          />
        </>
      )}
      {progress.kind === 'value' && (
        <>
          <label>
            Which value
            <select
              value={progress.source}
              onChange={({ target }) =>
                onChange({
                  ...progress,
                  source: target.value === 'weight' ? 'weight' : 'records',
                  start: NaN,
                  target: NaN,
                })
              }
            >
              <option value="records">One I write down here</option>
              <option value="weight">My weight</option>
            </select>
          </label>
          <div className="form-pair">
            {(['start', 'target'] as const).map((field) => (
              <NumberField
                key={`${progress.source}-${field}`}
                label={`${field === 'start' ? 'From' : 'To'}${progress.source === 'weight' ? `, ${units}` : ''}`}
                value={progress[field]}
                onChange={(value) => onChange({ ...progress, [field]: value })}
                {...(progress.source === 'weight' && {
                  format: (kg: number) => formatWeight(kg, units),
                  parse: (text: string) => parseWeight(text, units),
                })}
              />
            ))}
          </div>
          {progress.source === 'records' && (
            <label>
              Unit
              <input
                placeholder="min, points, words"
                value={progress.unit}
                onChange={({ target }) =>
                  onChange({ ...progress, unit: target.value })
                }
              />
            </label>
          )}
        </>
      )}
    </>
  );
}
