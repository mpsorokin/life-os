import { useState } from 'react';

interface Props {
  label: string;
  value: number | null;
  scale?: number; // 100: the value is in cents, the field shows whole units
  placeholder?: string;
  onChange: (value: number | null) => void;
}

const parse = (text: string) => {
  const clean = text.replace(/\s/g, '').replace(',', '.');
  const value = Number(clean);
  return clean && Number.isFinite(value) && value >= 0 ? value : null;
};

// A number typed as «2,5» or «2.5». The text stays as typed.
export default function DecimalInput(props: Props) {
  const { label, value, scale = 1, placeholder, onChange } = props;
  const [text, setText] = useState(() =>
    value === null ? '' : String(value / scale).replace('.', ','),
  );
  return (
    <input
      inputMode="decimal"
      aria-label={label}
      aria-invalid={(text.trim() !== '' && parse(text) === null) || undefined}
      placeholder={placeholder}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        const next = parse(event.target.value);
        // Hundredths are enough for both hours and money.
        onChange(
          next === null
            ? null
            : scale === 1
              ? Math.round(next * 100) / 100
              : Math.round(next * scale),
        );
      }}
    />
  );
}
