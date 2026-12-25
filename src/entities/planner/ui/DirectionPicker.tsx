import { color } from '@/shared/ui/index.ts';
import { DIRECTION_IDS, DIRECTIONS } from '../model/planner.ts';
import type { Direction } from '../model/types.ts';

interface Props {
  value: Direction;
  onChange: (dir: Direction) => void;
}

export function DirectionPicker({ value, onChange }: Props) {
  return (
    <fieldset>
      <legend>Direction</legend>
      <div className="chips">
        {DIRECTION_IDS.map((id) => (
          <button
            type="button"
            key={id}
            className="tinted"
            style={color(DIRECTIONS[id].color)}
            aria-pressed={value === id}
            onClick={() => onChange(id)}
          >
            <i className="dot" />
            {DIRECTIONS[id].name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
