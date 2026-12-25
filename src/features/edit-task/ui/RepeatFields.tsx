import { MAX_EVERY, type RepeatRule } from '@/entities/planner/index.ts';
import { weekdayOf } from '@/shared/lib/index.ts';
import { WeekdayPicker } from '@/shared/ui/index.ts';

const UNITS: Record<RepeatRule['unit'], { name: string; every: string }> = {
  day: { name: 'Daily', every: 'Days apart' },
  week: { name: 'Weekly', every: 'Weeks apart' },
  month: { name: 'Monthly', every: 'Months apart' },
  year: { name: 'Yearly', every: 'Years apart' },
};
const UNIT_IDS = Object.keys(UNITS) as RepeatRule['unit'][];

interface Props {
  rule: RepeatRule | null;
  until: string | null;
  start: string; // the day, or the Monday of the week, it starts with
  weekly: boolean; // for a whole week: repeats by weeks only
  onRule: (rule: RepeatRule | null) => void;
  onUntil: (until: string | null) => void;
}

export default function RepeatFields(props: Props) {
  const { rule, until, start, weekly, onRule, onUntil } = props;
  const units = weekly ? UNIT_IDS.filter((unit) => unit === 'week') : UNIT_IDS;
  const days = rule?.days ?? [weekdayOf(start)];
  return (
    <>
      <label>
        Repeat
        <select
          value={rule?.unit ?? ''}
          onChange={({ target: { value } }) => {
            const unit = units.find((id) => id === value);
            onRule(
              unit
                ? {
                    unit,
                    every: 1,
                    ...(unit === 'week' && { days: [weekdayOf(start)] }),
                  }
                : null,
            );
          }}
        >
          <option value="">Does not repeat</option>
          {units.map((unit) => (
            <option key={unit} value={unit}>
              {UNITS[unit].name}
            </option>
          ))}
        </select>
      </label>
      {rule?.unit === 'week' && !weekly && (
        <WeekdayPicker
          label="Repeat on"
          days={days}
          onChange={(chosen) => onRule({ ...rule, days: chosen })}
        />
      )}
      {rule && (
        <div className="form-pair">
          <label>
            {UNITS[rule.unit].every}
            <select
              value={rule.every}
              onChange={(event) =>
                onRule({ ...rule, every: Number(event.target.value) })
              }
            >
              {Array.from({ length: MAX_EVERY }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label>
            Repeat until
            <input
              type="date"
              min={start}
              value={until ?? ''}
              onChange={(event) => onUntil(event.target.value || null)}
            />
          </label>
        </div>
      )}
    </>
  );
}
