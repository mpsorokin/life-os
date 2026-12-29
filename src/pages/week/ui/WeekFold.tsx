import { Icon, type IconName } from '@/shared/ui/index.ts';

interface Props {
  icon: IconName;
  name: string;
  count: string;
  isOpen: boolean;
  onToggle: () => void;
}

// Only on a phone: the heading of a part that is folded to one line
export default function WeekFold(props: Props) {
  const { icon, name, count, isOpen, onToggle } = props;
  return (
    <h2 className="week-fold">
      <button type="button" aria-expanded={isOpen} onClick={onToggle}>
        <Icon name={icon} />
        {name}
        <span>{count}</span>
        <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />
      </button>
    </h2>
  );
}
