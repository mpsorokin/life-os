import { addDays, monthStart } from '@/shared/lib/index.ts';
import { WeekSwitch } from './WeekSwitch.tsx';

interface Props {
  label: string;
  monthly: boolean;
  day: string;
  today: string;
  onOpen: (day: string) => void;
}

// Goes back and forth by months or by weeks
export function PeriodSwitch(props: Props) {
  const { label, monthly, day, today, onOpen } = props;
  const open = (by: -1 | 1) =>
    onOpen(monthly ? monthStart(day, by) : addDays(day, 7 * by));
  return (
    <WeekSwitch
      label={label}
      names={monthly ? ['Previous month', 'Next month'] : undefined}
      onPrevious={() => open(-1)}
      onReset={() => onOpen(today)}
      onNext={() => open(1)}
    />
  );
}
