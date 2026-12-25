import { useMatches } from 'react-router';
import { sectionOf } from '@/app/sections.ts';
import { startFresh } from '@/app/startFresh.ts';
import { usePlanner } from '@/entities/planner/index.ts';
import { useToday } from '@/shared/lib/index.ts';

// Made-up data is always labelled until it is removed.
export default function ExampleNotice() {
  const today = useToday();
  const section = sectionOf(useMatches());
  if (!usePlanner(today).example || section === 'reading') return null;
  return (
    <div className="notice">
      This is an example with made-up data.
      <button type="button" onClick={startFresh}>
        Start fresh
      </button>
    </div>
  );
}
