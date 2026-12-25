import {
  findWorkoutTemplate,
  type Planner,
  type Training,
} from '@/entities/planner/index.ts';

const NONE = 'none';
const FREE = 'free';
const BY = 'by:'; // and the id of a template
const PLAIN = 'Workout'; // the title of a workout without a template

interface Props {
  planner: Planner;
  title: string;
  training: Training | undefined;
  onChange: (change: { title: string; training: Training | undefined }) => void;
}

// Whether a task of the gym is a workout, and what to do it by. The title follows the
// template until something else is written there.
export default function TrainingField(props: Props) {
  const { planner, title, training, onChange } = props;
  const nameOf = (id: string | undefined) =>
    id === undefined
      ? PLAIN
      : (findWorkoutTemplate(planner, id)?.name ?? PLAIN);
  const chosen = training?.template;
  const templates = planner.workoutTemplates.filter(
    ({ id, archived }) => !archived || id === chosen,
  );
  const isLost =
    chosen !== undefined && !templates.some(({ id }) => id === chosen);
  const isOwnTitle =
    title.trim() !== '' && title !== PLAIN && title !== nameOf(chosen);

  return (
    <label>
      Workout
      <select
        value={!training ? NONE : chosen === undefined ? FREE : BY + chosen}
        onChange={({ target: { value } }) => {
          if (value === NONE) {
            onChange({ title, training: undefined });
            return;
          }
          const id = value === FREE ? undefined : value.slice(BY.length);
          onChange({
            title: isOwnTitle ? title : nameOf(id),
            training: id === undefined ? {} : { template: id },
          });
        }}
      >
        <option value={NONE}>Not a workout</option>
        <option value={FREE}>Without a template</option>
        {isLost && <option value={BY + chosen}>A deleted template</option>}
        {templates.map(({ id, name }) => (
          <option key={id} value={BY + id}>
            Template: {name}
          </option>
        ))}
      </select>
    </label>
  );
}
