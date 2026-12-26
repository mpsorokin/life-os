import { useState } from 'react';
import {
  ingredientsOf,
  type Ingredient,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { per100Label } from '../model/amounts.ts';

const SHOWN = 6; // until all of them are asked for

interface Props {
  planner: Planner;
  onEdit: (product: Ingredient) => void;
}

// The user's own products, to correct a label or to put one away
export default function Products({ planner, onEdit }: Props) {
  const [isAll, setAll] = useState(false);
  const products = ingredientsOf(planner);
  const archived = ingredientsOf(planner, true);
  if (products.length + archived.length === 0) return null;

  const rows = (list: Ingredient[], label: string) => (
    <ul aria-label={label}>
      {list.map((product) => (
        <li key={product.id}>
          <p>
            <b>{product.name}</b>
            <span>{per100Label(product.per100)}</span>
          </p>
          <button
            type="button"
            className="icon-button"
            aria-label={`Edit the product ${product.name}`}
            onClick={() => onEdit(product)}
          >
            <Icon name="pencil" />
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="card food-products" aria-label="Products">
      <div className="card-top">
        <h2>Products</h2>
        <span>{products.length}</span>
      </div>
      {products.length > 0 ? (
        rows(isAll ? products : products.slice(0, SHOWN), 'Products')
      ) : (
        <p className="muted">All of them are in the archive.</p>
      )}
      {products.length > SHOWN && (
        <button
          type="button"
          className="add"
          aria-expanded={isAll}
          onClick={() => setAll(!isAll)}
        >
          <Icon name={isAll ? 'chevron-up' : 'chevron-down'} />
          {isAll ? 'Show fewer' : `Show all: ${products.length}`}
        </button>
      )}
      {archived.length > 0 && (
        <details>
          <summary>Archive, {counted(archived.length, 'product')}</summary>
          {rows(archived, 'Archived products')}
        </details>
      )}
    </section>
  );
}
