import { nameKey, type ExerciseDefinition } from '@/entities/planner/index.ts';
import equipment from './images/equipment.png';

const pictures = import.meta.glob<string>('./images/*.png', {
  eager: true,
  import: 'default',
});

// Extra names in the old Gym exports, which may have user-generated IDs.
const imported = new Map([
  ['abs', 'abs'],
  ['hummer', 'hammer-curl'],
  ['hammer curl', 'hammer-curl'],
]);

export default function ExerciseImage({
  exercise,
}: {
  exercise: ExerciseDefinition;
}) {
  const { id, name, aliases, muscle } = exercise;
  const match = [name, ...aliases]
    .map((n) => imported.get(nameKey(n)))
    .find(Boolean);
  const src =
    pictures[`./images/${id}.png`] ??
    pictures[`./images/${match}.png`] ??
    equipment;
  return (
    <span className="exercise-image" data-muscle={muscle}>
      <img src={src} alt="" />
    </span>
  );
}
