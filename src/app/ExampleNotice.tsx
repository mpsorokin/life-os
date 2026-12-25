import {
  changeWithUndo,
  cleanStart,
  usePlanner,
} from '@/entities/planner/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';

// Made-up data is always labelled until it is removed.
export default function ExampleNotice() {
  const today = toDay(useNow());
  if (!usePlanner(today).example) return null;
  return (
    <div className="notice">
      This is an example with made-up data.
      <button
        type="button"
        onClick={() =>
          changeWithUndo(
            (planner) => cleanStart(planner, today),
            'Example removed, the habits and the roadmaps stay',
          )
        }
      >
        Start fresh
      </button>
    </div>
  );
}
