import {
  changeWithUndo,
  cleanStart,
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
      <button
        type="button"
        onClick={() =>
          changeWithUndo(
            (planner) => cleanStart(planner, today),
            'Пример убран, привычки и дерево остались',
          )
        }
      >
        Начать с чистого
      </button>
    </div>
  );
}
