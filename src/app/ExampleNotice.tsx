import {
  changePlanner,
  emptyPlanner,
  usePlanner,
} from '@/entities/planner/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';

// Вымышленные данные всегда подписаны, пока их не убрали.
export default function ExampleNotice() {
  const today = toDay(useNow());
  if (!usePlanner(today).example) return null;
  return (
    <div className="notice">
      Это пример, данные вымышлены.
      <button type="button" onClick={() => changePlanner(today, emptyPlanner)}>
        Начать с чистого
      </button>
    </div>
  );
}
