import type { ReactNode } from 'react';
import type { Task } from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { lazyDialog } from '@/shared/ui/index.ts';
import { editedEvent, editedTask } from '../model.ts';

const TaskDialog = lazyDialog(() => import('./TaskDialog.tsx'));

interface Props {
  extra?: (task: Task) => ReactNode; // shown for a saved task
}

// One dialog for the whole app: opened with editTask(), newTask() and editEvent()
export function TaskEditor({ extra }: Props) {
  const task = useStoredValue(editedTask);
  const event = useStoredValue(editedEvent);
  return (task || event) && <TaskDialog extra={extra} />;
}
