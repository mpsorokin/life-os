import type { ReactNode } from 'react';

interface Props {
  checked: boolean;
  disabled?: boolean;
  className?: string;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

// A checkbox with its text, for forms and lists to choose from. A round mark of
// something done is CheckButton.
export function Check(props: Props) {
  const { checked, disabled, className, onChange, children } = props;
  return (
    <label className={className ? `form-check ${className}` : 'form-check'}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {children}
    </label>
  );
}
