import {
  formatLoad,
  parseLoad,
  type WeightUnit,
} from '@/entities/account/index.ts';
import { parseReps } from '@/entities/planner/index.ts';
import { NumberInput } from '@/shared/ui/index.ts';

interface Props {
  label: string;
  className: string;
  value: number | null;
  onChange: (value: number | null) => void;
}

export const RepsInput = (
  props: Props & { isAhead?: boolean; onFocus?: () => void },
) => (
  <NumberInput
    {...props}
    inputMode="numeric"
    hint="Reps are a whole number from 1 to 999."
    placeholder="–"
    parse={parseReps}
    format={String}
  />
);

// Shown in the units of the user, stored in kilograms
export const LoadInput = ({
  label,
  units,
  ...props
}: Props & { units: WeightUnit }) => (
  <NumberInput
    {...props}
    label={`${label}, ${units}`}
    inputMode="decimal"
    hint={`A weight is a number like 42.5, up to ${formatLoad(1000, units)} ${units}.`}
    placeholder="–"
    parse={(text) => parseLoad(text, units)}
    format={(kg) => formatLoad(kg, units)}
  />
);
