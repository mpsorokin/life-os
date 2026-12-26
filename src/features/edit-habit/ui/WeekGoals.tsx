import type { HabitWeek } from '@/entities/planner/index.ts';
import { counted, weekLabel } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';

import { agreedGoals, type Goals } from '../model/weekGoals.ts';

interface Props {
  weeks: HabitWeek[]; // with fewer days than the usual goal
  chosen: Goals;
  onChange: (goals: Goals) => void;
}

export default function WeekGoals({ weeks, chosen, onChange }: Props) {
  const agreed = agreedGoals(weeks, chosen);
  return weeks.map(({ monday, offer, usual }) => (
    <fieldset key={monday}>
      <legend>
        The week of {weekLabel(monday)} has {counted(offer ?? 0, 'day')} for it
      </legend>
      <Segment
        options={[
          [offer ?? usual, `Aim for ${offer ?? usual}`],
          [usual, `Keep ${usual}`],
        ]}
        value={agreed[monday]}
        onChange={(goal) => onChange({ ...chosen, [monday]: goal })}
      />
    </fieldset>
  ));
}
