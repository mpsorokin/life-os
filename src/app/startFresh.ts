import { changeWithUndo, cleanStart } from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';

// Removes the made-up data, and only it.
export const startFresh = () =>
  changeWithUndo(
    (planner) => cleanStart(planner, planDay(Date.now())),
    'Example removed, the habits and the roadmaps stay',
  );
