import type { Task } from '@/entities/planner/index.ts';
import { memoryValue } from '@/shared/lib/index.ts';

// Дело без id ещё не сохранено.
export type TaskDraft = Omit<Task, 'id'> & { id?: string };

export const editedTask = memoryValue<TaskDraft | null>(null);

export const editTask = (draft: TaskDraft) => editedTask.set(draft);

export const newTask = (date: string | null, extra: Partial<TaskDraft> = {}) =>
  editedTask.set({
    title: '',
    date,
    time: null,
    dir: 'life',
    done: false,
    ...extra,
  });
