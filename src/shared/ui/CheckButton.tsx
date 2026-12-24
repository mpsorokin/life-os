import { Icon } from './Icon.tsx';

interface Props {
  checked: boolean;
  label: string;
  onToggle: () => void;
}

// Кружок 28px, область нажатия 44px. Цвет берёт у родителя с классом tinted.
export function CheckButton({ checked, label, onToggle }: Props) {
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
