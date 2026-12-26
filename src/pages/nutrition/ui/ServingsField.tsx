import { NumberInput } from '@/shared/ui/index.ts';
import { formatPortion, parsePortion } from '../model/amounts.ts';

interface Props {
  label: string;
  isFirst?: boolean;
  value: number | null;
  onChange: (value: number | null) => void;
}

export default function ServingsField({ label, ...props }: Props) {
  return (
    <label>
      {label}
      <NumberInput
        {...props}
        className="field"
        label={label}
        placeholder=""
        inputMode="decimal"
        hint="A number, more than zero. Half of one is 0.5."
        parse={parsePortion}
        format={formatPortion}
      />
    </label>
  );
}
