import { useRef, useState } from 'react';
import {
  foodOn,
  usePlanner,
  type FoodLog,
  type Ingredient,
} from '@/entities/planner/index.ts';
import {
  addDays,
  shortDate,
  useDayParam,
  useFocusNext,
} from '@/shared/lib/index.ts';
import { PageHead, WeekSwitch } from '@/shared/ui/index.ts';
import { LifestyleTabs } from '@/widgets/section-tabs/index.ts';
import AddFood from './AddFood.tsx';
import DaySummary from './DaySummary.tsx';
import EditEntry from './EditEntry.tsx';
import EditProduct from './EditProduct.tsx';
import Journal from './Journal.tsx';
import Products from './Products.tsx';
import './nutrition.css';

// One dialog at a time
type Open =
  | { kind: 'add'; day: string }
  | { kind: 'entry'; log: FoodLog }
  | { kind: 'product'; product: Ingredient };

const ADD = '.food-tools .btn';

export default function NutritionPage() {
  const { today, day: asked, openDay } = useDayParam();
  const planner = usePlanner(today);
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(root);
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);

  const day = asked > today ? today : asked; // nothing is eaten ahead
  const logs = foodOn(planner, day);
  return (
    <>
      <PageHead title="Nutrition">
        <LifestyleTabs />
        <WeekSwitch
          label={day === today ? 'Today' : shortDate(day)}
          names={['Previous day', 'Next day']}
          onPrevious={() => openDay(addDays(day, -1))}
          onReset={() => openDay(today)}
          onNext={() => openDay(addDays(day, 1))}
          nextDisabled={day >= today}
        />
      </PageHead>
      <div className="nutrition" ref={root}>
        <DaySummary logs={logs} />
        <Journal
          key={day}
          logs={logs}
          day={day}
          today={today}
          onDay={openDay}
          onAdd={() => setOpen({ kind: 'add', day })}
          onEdit={(log) => setOpen({ kind: 'entry', log })}
        />
        <Products
          planner={planner}
          onEdit={(product) => setOpen({ kind: 'product', product })}
        />
      </div>
      {open?.kind === 'add' && (
        <AddFood planner={planner} day={open.day} onClose={close} />
      )}
      {open?.kind === 'entry' && (
        <EditEntry
          log={open.log}
          onRemoved={() => focusNext(ADD)}
          onClose={close}
        />
      )}
      {open?.kind === 'product' && (
        <EditProduct
          planner={planner}
          product={open.product}
          onMoved={() => focusNext('.food-products summary', ADD)}
          onClose={close}
        />
      )}
    </>
  );
}
