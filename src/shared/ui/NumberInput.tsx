import { useId, useState } from 'react';

interface Props {
  id?: string;
  label: string;
  className: string;
  value: number | null;
  inputMode: 'numeric' | 'decimal';
  placeholder: string;
  hint: string; // what may be written here
  isAhead?: boolean;
  isFirst?: boolean; // the focus starts here
  parse: (text: string) => number | null;
  format: (value: number) => string;
  onFocus?: () => void;
  onChange: (value: number | null) => void;
}

// Keeps the text while it is typed, “42,” too, and then shows the stored number. A
// text that is no number stays with a hint and is stored as nothing.
export function NumberInput(props: Props) {
  const { value, parse, onChange } = props;
  const hintId = useId();
  const [text, setText] = useState<string | null>(null); // null: nobody types
  const [wasLeft, setWasLeft] = useState(false);
  const isWrong = text !== null && text.trim() !== '' && parse(text) === null;
  const isShown = isWrong && wasLeft;
  return (
    <>
      <input
        id={props.id}
        className={props.className}
        inputMode={props.inputMode}
        autoComplete="off"
        autoFocus={props.isFirst}
        data-autofocus={props.isFirst ? '' : undefined}
        aria-label={props.label}
        aria-invalid={isShown || undefined}
        aria-describedby={isShown ? hintId : undefined}
        data-wrong={isWrong || undefined}
        data-up={props.isAhead || undefined}
        placeholder={props.placeholder}
        value={text ?? (value === null ? '' : props.format(value))}
        onFocus={props.onFocus}
        onChange={(event) => {
          setText(event.target.value);
          onChange(parse(event.target.value));
        }}
        onBlur={() => {
          setWasLeft(isWrong);
          if (!isWrong) setText(null);
        }}
      />
      {isShown && (
        <small id={hintId} className="field-hint" role="alert">
          {props.hint}
        </small>
      )}
    </>
  );
}
