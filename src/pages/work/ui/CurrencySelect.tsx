import {
  CURRENCIES,
  CURRENCY_IDS,
  type Currency,
} from '@/entities/planner/index.ts';

interface Props {
  value: Currency;
  onChange: (currency: Currency) => void;
}

export default function CurrencySelect({ value, onChange }: Props) {
  return (
    <label>
      Currency
      <select
        value={value}
        onChange={(event) => {
          const id = CURRENCY_IDS.find((c) => c === event.target.value);
          if (id) onChange(id);
        }}
      >
        {CURRENCY_IDS.map((id) => (
          <option key={id} value={id}>
            {CURRENCIES[id]} {id}
          </option>
        ))}
      </select>
    </label>
  );
}
