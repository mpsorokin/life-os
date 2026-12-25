import { useEffect, useState } from 'react';
import {
  readHistory,
  type PlanChange,
  type Planner,
} from '@/entities/planner/index.ts';

// undefined: not read yet, null: this browser does not keep it
export function useHistory(planner: Planner): PlanChange[] | null | undefined {
  const [changes, setChanges] = useState<PlanChange[] | null>();
  // Every change of the plan adds a record.
  useEffect(() => {
    let current = true;
    readHistory().then(
      (all) => current && setChanges(all),
      () => current && setChanges(null),
    );
    return () => {
      current = false;
    };
  }, [planner]);
  return changes;
}
