import { useStoredValue } from '@/shared/lib/index.ts';
import { lazyDialog } from '@/shared/ui/index.ts';
import { editedHabit } from '../model.ts';

const HabitDialog = lazyDialog(() => import('./HabitDialog.tsx'));

// One dialog for the whole app: opened with editHabit() and newHabit()
export function HabitEditor() {
  const draft = useStoredValue(editedHabit);
  return draft && <HabitDialog draft={draft} />;
}
