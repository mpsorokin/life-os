import { ACCENTS, accentStore, type Accent } from '@/app/accent.ts';
import { useStoredValue } from '@/shared/lib/index.ts';

export default function AccentPicker() {
  const current = useStoredValue(accentStore);
  return (
    <div className="accents" role="group" aria-label="Цвет планера">
      {(Object.keys(ACCENTS) as Accent[]).map((key) => (
        <button
          type="button"
          key={key}
          title={ACCENTS[key].name}
          aria-label={ACCENTS[key].name}
          aria-pressed={key === current}
          onClick={() => accentStore.set(key)}
        >
          <i style={{ background: ACCENTS[key].color }} />
        </button>
      ))}
    </div>
  );
}
