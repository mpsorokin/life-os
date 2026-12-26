import {
  archiveIngredient,
  changePlanner,
  changeWithUndo,
  findIngredient,
  saveIngredient,
  type Ingredient,
  type Planner,
} from '@/entities/planner/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import ProductForm from './ProductForm.tsx';

interface Props {
  planner: Planner;
  product: Ingredient;
  onMoved: () => void; // to the archive or back
  onClose: () => void;
}

export default function EditProduct(props: Props) {
  const { planner, product, onMoved, onClose } = props;
  const { id, name, archived } = product;
  return (
    <Dialog title="Product" onClose={onClose}>
      <p className="muted">
        A change counts for new entries only. What is in the journal keeps the
        label it was written down with.
      </p>
      <ProductForm
        planner={planner}
        id={id}
        name={name}
        per100={product.per100}
        submit="Save"
        onSave={(changed) => {
          changePlanner((p) =>
            saveIngredient(p, { ...findIngredient(p, id), ...changed }),
          );
          onClose();
        }}
      >
        <button
          type="button"
          className="btn soft"
          onClick={() => {
            onMoved();
            changeWithUndo(
              (p) => archiveIngredient(p, id, !archived),
              archived
                ? `“${name}” is back in the products`
                : `“${name}” moved to the archive`,
            );
            onClose();
          }}
        >
          {archived ? 'Bring back' : 'Archive'}
        </button>
      </ProductForm>
    </Dialog>
  );
}
