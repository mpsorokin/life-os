import { ACCENTS, accentStore, type Accent } from '@/app/accent.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Swatches } from '@/shared/ui/index.ts';

const OPTIONS = (Object.keys(ACCENTS) as Accent[]).map(
  (id) => [id, ACCENTS[id].name, ACCENTS[id].color] as const,
);

export default function AccentPicker() {
  return (
    <Swatches
      label="Planner colour"
      options={OPTIONS}
      value={useStoredValue(accentStore)}
      onChange={accentStore.set}
    />
  );
}
