import { usePlanner } from '@/entities/planner/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';
import { LifestyleTabs } from '@/widgets/section-tabs/index.ts';
import WeightCard from './WeightCard.tsx';
import './weight.css';

export default function WeightPage() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  return (
    <>
      <div className="page-head">
        <h1>Weight</h1>
        <div className="head-actions">
          <LifestyleTabs />
        </div>
      </div>
      <WeightCard planner={planner} today={today} />
    </>
  );
}
