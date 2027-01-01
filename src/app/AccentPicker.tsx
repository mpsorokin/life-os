import { ACCENTS, type Accent } from '@/app/accent.ts';
import { color, Icon } from '@/shared/ui/index.ts';

interface Props {
  value: Accent;
  onChange: (accent: Accent) => void;
  onPeek: (accent: Accent | null) => void; // under the mouse, null: gone
}

export default function AccentPicker({ value, onChange, onPeek }: Props) {
  return (
    <div className="palettes" onPointerLeave={() => onPeek(null)}>
      {(Object.keys(ACCENTS) as Accent[]).map((id) => (
        <button
          type="button"
          key={id}
          title={ACCENTS[id].name}
          aria-label={ACCENTS[id].name}
          aria-pressed={id === value}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') onPeek(id);
          }}
          onClick={() => onChange(id)}
        >
          <i style={color(ACCENTS[id].color)}>
            {id === value && <Icon name="check" />}
          </i>
        </button>
      ))}
    </div>
  );
}
