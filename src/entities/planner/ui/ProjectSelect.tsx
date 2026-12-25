import type { Project } from '../model/types.ts';

interface Props {
  label?: string; // not needed inside a <label>
  projects: Project[];
  value: string | null | undefined;
  onChange: (id: string | null) => void;
}

export function ProjectSelect({ label, projects, value, onChange }: Props) {
  return (
    <select
      aria-label={label}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value || null)}
    >
      <option value="">No project</option>
      {projects.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}
