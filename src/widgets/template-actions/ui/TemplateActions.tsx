import type { ReactNode } from 'react';
import { changeWithUndo, type Planner } from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Icon, type IconName } from '@/shared/ui/index.ts';

interface Props {
  id: string;
  name: string;
  archived: boolean | undefined;
  main?: ReactNode; // the button that uses the template, if it stands here
  onEdit: () => void;
  archive: (planner: Planner, id: string, archived: boolean) => Planner;
  copy: (planner: Planner, id: string, newId: () => string) => Planner;
  remove: (planner: Planner, id: string) => Planner;
}

// What can be done with a template, of a day, a week or a workout
export function TemplateActions(props: Props) {
  const { id, name, archived } = props;
  const text = (label: string, onClick: () => void) => (
    <button
      type="button"
      className="btn soft"
      aria-label={`${label}: ${name}`}
      onClick={onClick}
    >
      {label}
    </button>
  );
  const icon = (label: string, picture: IconName, onClick: () => void) => (
    <button
      type="button"
      className="icon-button"
      title={label}
      aria-label={`${label}: ${name}`}
      onClick={onClick}
    >
      <Icon name={picture} />
    </button>
  );
  if (archived)
    return (
      <>
        {text('Bring back', () =>
          changeWithUndo(
            (p) => props.archive(p, id, false),
            `“${name}” is back in the library`,
          ),
        )}
        {text('Delete', () =>
          changeWithUndo(
            (p) => props.remove(p, id),
            `Template “${name}” deleted`,
          ),
        )}
      </>
    );
  return (
    <>
      {props.main}
      {text('Edit', props.onEdit)}
      {icon('Duplicate', 'copy', () =>
        changeWithUndo((p) => props.copy(p, id, uid), `“${name}” duplicated`),
      )}
      {icon('Archive', 'archive', () =>
        changeWithUndo(
          (p) => props.archive(p, id, true),
          `“${name}” moved to the archive`,
        ),
      )}
    </>
  );
}
