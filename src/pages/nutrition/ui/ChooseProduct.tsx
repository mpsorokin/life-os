import { useState } from 'react';
import {
  changePlanner,
  saveIngredient,
  type Ingredient,
  type Planner,
} from '@/entities/planner/index.ts';
import BackButton from './BackButton.tsx';
import PickProduct from './PickProduct.tsx';
import ProductForm from './ProductForm.tsx';

interface Props {
  planner: Planner;
  onPick: (product: Ingredient) => void;
  onBack: () => void;
}

// One more product for a meal: found, or made right here
export default function ChooseProduct({ planner, onPick, onBack }: Props) {
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState<string | null>(null);
  if (newName !== null)
    return (
      <>
        <BackButton onClick={() => setNewName(null)}>
          Back to products
        </BackButton>
        <ProductForm
          planner={planner}
          name={newName}
          submit="Save product"
          onSave={(made) => {
            changePlanner((p) => saveIngredient(p, made));
            onPick(made);
          }}
        />
      </>
    );
  return (
    <>
      <BackButton onClick={onBack}>Back to the meal</BackButton>
      <PickProduct
        planner={planner}
        query={query}
        onQuery={setQuery}
        onPick={onPick}
        onCreate={setNewName}
      />
    </>
  );
}
