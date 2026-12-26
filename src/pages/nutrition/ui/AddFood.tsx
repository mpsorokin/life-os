import { useState } from 'react';
import {
  changePlanner,
  changeWithUndo,
  findIngredient,
  logFood,
  saveIngredient,
  type Ingredient,
  type Planner,
} from '@/entities/planner/index.ts';
import { fullDate, uid } from '@/shared/lib/index.ts';
import { Dialog, Icon } from '@/shared/ui/index.ts';
import PickProduct from './PickProduct.tsx';
import PortionForm from './PortionForm.tsx';
import ProductForm from './ProductForm.tsx';

type Step =
  | { kind: 'pick' }
  | { kind: 'create'; name: string }
  | { kind: 'portion'; product: Ingredient };

const TITLES: Record<Step['kind'], string> = {
  pick: 'Add food',
  create: 'New product',
  portion: 'How much',
};

interface Props {
  planner: Planner;
  day: string; // stays the same if midnight comes meanwhile
  onClose: () => void;
}

// One dialog with three steps: find a product, make it if it is not there, say how much
export default function AddFood({ planner, day, onClose }: Props) {
  const [id] = useState(uid); // of the entry: sent twice, it is one
  const [query, setQuery] = useState('');
  const [step, setStep] = useState<Step>({ kind: 'pick' });

  const save = (product: Ingredient, grams: number) => {
    changeWithUndo(
      (p) => logFood(p, { id, day, grams }, product),
      `${product.name}, ${grams} g added`,
    );
    onClose();
  };
  const product =
    step.kind === 'portion' &&
    (findIngredient(planner, step.product.id) ?? step.product);
  return (
    <Dialog title={TITLES[step.kind]} onClose={onClose}>
      <div className="food-steps">
        <p className="muted">For {fullDate(day)}</p>
        {step.kind !== 'pick' && (
          <button
            type="button"
            className="add"
            onClick={() => setStep({ kind: 'pick' })}
          >
            <Icon name="chevron-left" />
            Back to products
          </button>
        )}
        {step.kind === 'pick' && (
          <PickProduct
            planner={planner}
            query={query}
            onQuery={setQuery}
            onPick={(picked) => setStep({ kind: 'portion', product: picked })}
            onCreate={(name) => setStep({ kind: 'create', name })}
          />
        )}
        {step.kind === 'create' && (
          <ProductForm
            planner={planner}
            name={step.name}
            submit="Save product"
            onSave={(made) => {
              changePlanner((p) => saveIngredient(p, made));
              setStep({ kind: 'portion', product: made });
            }}
          />
        )}
        {product && (
          <PortionForm
            name={product.name}
            per100={product.per100}
            grams={null}
            onSave={(grams) => save(product, grams)}
          />
        )}
      </div>
    </Dialog>
  );
}
