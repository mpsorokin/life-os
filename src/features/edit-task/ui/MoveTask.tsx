import { useStoredValue } from '@/shared/lib/index.ts';
import { lazyDialog } from '@/shared/ui/index.ts';
import { movedTask } from '../model.ts';

const MoveDialog = lazyDialog(() => import('./MoveDialog.tsx'));

// One dialog for the whole app: opened with askToMove()
export function MoveTask() {
  const request = useStoredValue(movedTask);
  return request && <MoveDialog request={request} />;
}
