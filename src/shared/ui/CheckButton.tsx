import { Icon } from './Icon.tsx';

interface Props {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onToggle: () => void;
}

// 28px circle, 44px tap target. Takes its colour from a parent with class `tinted`.
export function CheckButton({ checked, label, disabled, onToggle }: Props) {
  return (
    <button
      type="button"
      className="check"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
    >
      <span>{checked && <Icon name="check" />}</span>
    </button>
  );
}
