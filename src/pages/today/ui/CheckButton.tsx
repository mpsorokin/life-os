import { Icon } from '@/shared/ui/index.ts';

interface Props {
  checked: boolean;
  label: string;
  onToggle: () => void;
}

// Цвет берёт из --c родителя с классом tinted.
export default function CheckButton({ checked, label, onToggle }: Props) {
  return (
    <button
      type="button"
      className="check"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
    >
      <span>{checked && <Icon name="check" />}</span>
    </button>
  );
}
