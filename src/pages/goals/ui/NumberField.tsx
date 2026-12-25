import { useState } from 'react';

interface Props {
  label: string;
  value: number; // NaN: not typed yet
  onChange: (value: number) => void;
  format?: (value: number) => string;
  parse?: (text: string) => number | null;
}

const parsePlain = (text: string) =>
  /^-?\d+([.,]\d+)?$/.test(text.trim()) ? Number(text.replace(',', '.')) : null;

// Keeps the text as it is typed. With other units it needs a `key` of its own.
export default function NumberField(props: Props) {
  const { value, format = String, parse = parsePlain } = props;
  const [text, setText] = useState(() =>
    Number.isFinite(value) ? format(value) : '',
  );
  return (
    <label>
      {props.label}
      <input
        inputMode="decimal"
        value={text}
        onChange={({ target }) => {
          setText(target.value);
          props.onChange(parse(target.value) ?? NaN);
        }}
      />
    </label>
  );
}
