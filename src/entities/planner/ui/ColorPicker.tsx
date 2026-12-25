import { Swatches } from '@/shared/ui/index.ts';
import { COLORS } from '../model/planner.ts';

const OPTIONS = COLORS.map(([name, value]) => [value, name, value] as const);

interface Props {
  value: string;
  onChange: (color: string) => void;
}

// The colour of a habit, a goal or a project
export function ColorPicker({ value, onChange }: Props) {
  return (
    <fieldset>
      <legend>Colour</legend>
      <Swatches
        label="Colour"
        options={OPTIONS}
        value={value}
        onChange={onChange}
      />
    </fieldset>
  );
}
