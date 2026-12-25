import { MAX_EVERY, type RepeatRule } from '@/entities/planner/index.ts';
import { weekdayOf, WEEKDAY_LABELS } from '@/shared/lib/index.ts';

const UNITS: Record<RepeatRule['unit'], { name: string; every: string }> = {
  day: { name: 'По дням', every: 'Раз в сколько дней' },
  week: { name: 'По неделям', every: 'Раз в сколько недель' },
  month: { name: 'По месяцам', every: 'Раз в сколько месяцев' },
  year: { name: 'По годам', every: 'Раз в сколько лет' },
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
        Повтор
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
          <option value="">Не повторять</option>
          {units.map((unit) => (
            <option key={unit} value={unit}>
              {UNITS[unit].name}
            </option>
          ))}
        </select>
      </label>
      {rule?.unit === 'week' && !weekly && (
        <div className="weekday-picker" role="group" aria-label="Дни повтора">
          {WEEKDAY_LABELS.map((label, i) => (
            <button
              type="button"
              key={label}
              aria-pressed={days.includes(i + 1)}
              onClick={() =>
                onRule({
                  ...rule,
                  days: days.includes(i + 1)
                    ? days.filter((day) => day !== i + 1)
                    : [...days, i + 1].sort((a, b) => a - b),
                })
              }
            >
              {label}
            </button>
          ))}
        </div>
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
            Повторять до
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
