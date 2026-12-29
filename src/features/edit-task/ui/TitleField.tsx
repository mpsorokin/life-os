import { useId, useState } from 'react';

interface Props {
  label: string;
  value: string;
  isNew: boolean;
  error: string; // why it cannot be saved without one
  onChange: (value: string) => void;
}

// The name of a task or an event. A new one is empty at first, so nothing is said of it
// until something was typed.
export function TitleField({ label, value, isNew, error, onChange }: Props) {
  const [isTouched, setTouched] = useState(!isNew);
  const id = useId();
  const isWrong = isTouched && value.trim() === '';
  return (
    <>
      <label>
        {label}
        <input
          data-autofocus={isNew ? '' : undefined}
          value={value}
          aria-invalid={isWrong || undefined}
          aria-describedby={isWrong ? id : undefined}
          onChange={(event) => {
            setTouched(true);
            onChange(event.target.value);
          }}
        />
      </label>
      {isWrong && (
        <p id={id} className="form-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
