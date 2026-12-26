import { useState, type ReactNode, type SubmitEvent } from 'react';
import {
  countedLabel,
  nutrientsIn,
  per100Label,
  type Nutrients,
} from '@/entities/planner/index.ts';
import { FormActions, NumberInput } from '@/shared/ui/index.ts';
import { parsePortion } from '../model/amounts.ts';

interface Props {
  name: string;
  per100: Nutrients;
  grams: number | null;
  onSave: (grams: number) => void;
  onRemove?: () => void;
  children?: ReactNode; // another field
}

// How much of a product it was, and what that comes to
export default function PortionForm(props: Props) {
  const { name, per100 } = props;
  const [grams, setGrams] = useState(props.grams);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (grams !== null) props.onSave(grams);
  };
  return (
    <form className="food-form" onSubmit={submit}>
      <div>
        <p className="food-name">{name}</p>
        <p className="muted">{per100Label(per100)}</p>
      </div>
      <label>
        Mass, g
        <NumberInput
          isFirst
          className="field"
          label="Mass, g"
          placeholder=""
          inputMode="decimal"
          hint="A mass in grams, more than zero."
          value={grams}
          parse={parsePortion}
          format={String}
          onChange={setGrams}
        />
      </label>
      {props.children}
      <output className="food-preview">
        {grams === null
          ? 'Enter the mass to see what it comes to.'
          : countedLabel(nutrientsIn(per100, grams))}
      </output>
      <FormActions ready={grams !== null} onRemove={props.onRemove} />
    </form>
  );
}
