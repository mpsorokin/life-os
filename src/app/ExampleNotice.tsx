import { useMatches } from 'react-router';
import { sectionOf } from '@/app/sections.ts';
import StartFresh from '@/app/StartFresh.tsx';
import { usePlanner } from '@/entities/planner/index.ts';
import { useToday } from '@/shared/lib/index.ts';

// Made-up data is always labelled until it is removed.
export default function ExampleNotice() {
  const today = useToday();
  const section = sectionOf(useMatches());
  const planner = usePlanner(today);
  if (!planner.example || section === 'reading') return null;
  return (
    <details className="demo-info">
      <summary>Demo data</summary>
      <div>
        This is an example with made-up data.
        <StartFresh planner={planner} className="link-button">
          Start fresh
        </StartFresh>
      </div>
    </details>
  );
}
