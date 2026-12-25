import { usePlanner } from '@/entities/planner/index.ts';
import { useToday } from '@/shared/lib/index.ts';
import { PageHead } from '@/shared/ui/index.ts';
import { LifestyleTabs } from '@/widgets/section-tabs/index.ts';
import WeightCard from './WeightCard.tsx';
import './weight.css';

export default function WeightPage() {
  const today = useToday();
  const planner = usePlanner(today);
  return (
    <>
      <PageHead title="Weight">
        <LifestyleTabs />
      </PageHead>
      <WeightCard planner={planner} today={today} />
    </>
  );
}
