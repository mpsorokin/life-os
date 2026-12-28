import { useState } from 'react';
import {
  formatLoad,
  formatWeight,
  parseLoad,
  type WeightUnit,
} from '@/entities/account/index.ts';
import { estimateMax, parseFewReps } from '@/entities/planner/index.ts';
import { Fold, NumberInput } from '@/shared/ui/index.ts';

// Counts from what is typed here and stores nothing.
export default function MaxEstimator({ units }: { units: WeightUnit }) {
  const [loadKg, setLoadKg] = useState<number | null>(null);
  const [reps, setReps] = useState<number | null>(null);
  const estimate = estimateMax(loadKg, reps);
  // One digit: more would promise what a formula does not know.
  const label = (kg: number) => `${Number(formatWeight(kg, units))} ${units}`;
  return (
    <Fold title="Estimate a one-rep max" className="max-estimator">
      {() => (
        <>
          <div className="form form-pair">
            <label>
              Weight, {units}
              <NumberInput
                label={`Weight of the set, ${units}`}
                className="max-load"
                inputMode="decimal"
                placeholder="–"
                hint="A weight is a number above zero, like 42.5."
                value={loadKg}
                parse={(text) => parseLoad(text, units) || null}
                format={(kg) => formatLoad(kg, units)}
                onChange={setLoadKg}
              />
            </label>
            <label>
              Reps, 1–10
              <NumberInput
                label="Reps of the set, 1 to 10"
                className="max-reps"
                inputMode="numeric"
                placeholder="–"
                hint="A whole number from 1 to 10: with more reps the formulas are too far off."
                value={reps}
                parse={parseFewReps}
                format={String}
                onChange={setReps}
              />
            </label>
          </div>
          <p aria-live="polite">
            {estimate === null ? (
              'Fill in a set that you have done.'
            ) : reps === 1 ? (
              <>
                <b>{label(estimate.epley)}</b>, as one rep is the answer itself
              </>
            ) : (
              <>
                About <b>{label(estimate.epley)}</b> by Epley,{' '}
                <b>{label(estimate.brzycki)}</b> by Brzycki
              </>
            )}
          </p>
          <p className="muted">
            This is an estimate, not a result: it is not stored and is no
            record.
          </p>
        </>
      )}
    </Fold>
  );
}
