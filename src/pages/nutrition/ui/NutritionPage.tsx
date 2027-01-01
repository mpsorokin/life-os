import { useRef, useState } from 'react';
import {
  foodOn,
  targetsOn,
  usePlanner,
  type FoodLog,
  type Ingredient,
  type Meal,
} from '@/entities/planner/index.ts';
import { fullDate, useDayParam, useFocusNext } from '@/shared/lib/index.ts';
import { PrintButton } from '@/shared/ui/index.ts';
import { LifestyleDay, LifestyleHead } from '@/widgets/section-tabs/index.ts';
import AddFood, { type Step } from './AddFood.tsx';
import DaySummary from './DaySummary.tsx';
import EditEntry from './EditEntry.tsx';
import EditMeal from './EditMeal.tsx';
import EditMealEntry from './EditMealEntry.tsx';
import EditProduct from './EditProduct.tsx';
import FoodSheet from './FoodSheet.tsx';
import FoodShelf from './FoodShelf.tsx';
import FoodWeek from './FoodWeek.tsx';
import Journal from './Journal.tsx';
import Targets from './Targets.tsx';
import './nutrition.css';

// One dialog at a time
type Open =
  | { kind: 'add'; day: string; start?: Step }
  | { kind: 'entry'; log: FoodLog }
  | { kind: 'product'; product: Ingredient }
  | { kind: 'meal'; meal: Meal | null }
  | { kind: 'targets' };

const ADD = '.food-summary .btn';
const ARCHIVE = '.food-shelf details summary';
const SHELF = ".food-shelf [aria-pressed='true']";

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
      <LifestyleHead
        title="Nutrition"
        noPrint
        action={<PrintButton name={`Nutrition, ${fullDate(day)}`} />}
      >
        <LifestyleDay
          label="Day of the journal"
          day={day}
          today={today}
          onDay={openDay}
        />
      </LifestyleHead>
      <div className="nutrition" ref={root} data-noprint="">
        <DaySummary
          logs={logs}
          targets={targetsOn(planner, day)}
          day={day}
          isToday={day === today}
          onAdd={() => setOpen({ kind: 'add', day })}
          onTargets={() => setOpen({ kind: 'targets' })}
        />
        {logs.length > 0 && (
          <Journal
            planner={planner}
            logs={logs}
            day={day}
            today={today}
            onEdit={(log) => setOpen({ kind: 'entry', log })}
            onRecipe={(meal) => setOpen({ kind: 'meal', meal })}
          />
        )}
        <FoodWeek
          planner={planner}
          day={day}
          today={today}
          onWeek={openDay}
          onDay={(next) => {
            focusNext('.food-journal h2'); // it may be out of sight on a phone
            openDay(next);
          }}
        />
        <FoodShelf
          planner={planner}
          onAdd={(start) => setOpen({ kind: 'add', day, start })}
          onMeal={(meal) => setOpen({ kind: 'meal', meal })}
          onProduct={(product) => setOpen({ kind: 'product', product })}
        />
      </div>
      <FoodSheet planner={planner} day={day} today={today} />
      {open?.kind === 'add' && (
        <AddFood
          planner={planner}
          day={open.day}
          start={open.start}
          onClose={close}
        />
      )}
      {open?.kind === 'entry' &&
        (open.log.kind === 'meal' ? (
          <EditMealEntry
            planner={planner}
            log={open.log}
            onRemoved={() => focusNext(ADD)}
            onClose={close}
          />
        ) : (
          <EditEntry
            log={open.log}
            onRemoved={() => focusNext(ADD)}
            onClose={close}
          />
        ))}
      {open?.kind === 'meal' && (
        <EditMeal
          planner={planner}
          meal={open.meal}
          onMoved={() => focusNext(ARCHIVE, SHELF)}
          onClose={close}
        />
      )}
      {open?.kind === 'targets' && (
        <Targets planner={planner} day={day} onClose={close} />
      )}
      {open?.kind === 'product' && (
        <EditProduct
          planner={planner}
          product={open.product}
          onMoved={() => focusNext(ARCHIVE, SHELF)}
          onClose={close}
        />
      )}
    </>
  );
}
