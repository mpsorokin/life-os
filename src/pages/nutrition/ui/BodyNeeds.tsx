import { useState } from 'react';
import {
  formatWeight,
  parseWeight,
  profileStore,
  weightHint,
} from '@/entities/account/index.ts';
import {
  ACTIVITIES,
  countedLabel,
  dailyNeeds,
  lastWeighing,
  parseAge,
  parseHeight,
  PER_KG,
  type Activity,
  type Nutrients,
  type Planner,
  type Sex,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Fold, NumberInput } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  onFill: (needs: Nutrients) => void;
}

// Counts from what is typed here and stores nothing: the numbers go into the form.
export default function BodyNeeds({ planner, onFill }: Props) {
  const { units } = useStoredValue(profileStore);
  const [sex, setSex] = useState<Sex | ''>('');
  const [age, setAge] = useState<number | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [kg, setKg] = useState(lastWeighing(planner)?.kg ?? null);
  const [activity, setActivity] = useState<Activity>('moderate');
  const needs =
    sex && age !== null && height !== null && kg !== null
      ? dailyNeeds({ sex, age, height, kg, activity })
      : null;
  return (
    <Fold title="Work them out from the body" className="food-needs">
      {() => (
        <>
          <div className="form form-pair">
            <label>
              Sex, for the formula
              <select
                value={sex}
                onChange={(event) => setSex(event.target.value as Sex | '')}
              >
                <option value="">Choose</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
            <label>
              Age
              <NumberInput
                className="field"
                label="Age"
                inputMode="numeric"
                placeholder="–"
                hint="From 18 to 100: the formula is for adults."
                value={age}
                parse={parseAge}
                format={String}
                onChange={setAge}
              />
            </label>
            <label>
              Height, cm
              <NumberInput
                className="field"
                label="Height, cm"
                inputMode="numeric"
                placeholder="–"
                hint="A height from 100 to 250 cm."
                value={height}
                parse={parseHeight}
                format={String}
                onChange={setHeight}
              />
            </label>
            <label>
              Weight, {units}
              <NumberInput
                className="field"
                label={`Weight, ${units}`}
                inputMode="decimal"
                placeholder="–"
                hint={`${weightHint(units)}.`}
                value={kg}
                parse={(text) => parseWeight(text, units)}
                format={(value) => formatWeight(value, units)}
                onChange={setKg}
              />
            </label>
          </div>
          <label className="food-activity">
            Activity
            <select
              value={activity}
              onChange={(event) => setActivity(event.target.value as Activity)}
            >
              {ACTIVITIES.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <p aria-live="polite">
            {needs ? (
              <>
                About <b>{countedLabel(needs)}</b>
              </>
            ) : (
              'Fill in all of it to see the numbers.'
            )}
          </p>
          <button
            type="button"
            className="btn soft"
            disabled={!needs}
            onClick={() => needs && onFill(needs)}
          >
            Fill in the targets
          </button>
          <p className="muted">
            An estimate to keep the weight as it is, by the Mifflin–St Jeor
            formula, with {PER_KG.protein} g of protein and {PER_KG.fat} g of
            fat for a kilogram. Nothing of this is stored, and you can change
            the numbers before you save them.
          </p>
        </>
      )}
    </Fold>
  );
}
