import { CARDS, type CardKey } from '@/entities/account/index.ts';

interface Props {
  hidden: CardKey[];
  onAdd: (key: CardKey) => void;
}

// The cards that are not on Today, under the editor
export default function MoreCards({ hidden, onAdd }: Props) {
  return (
    <section className="card edit-more" aria-label="More cards">
      <h2>More cards</h2>
      {hidden.length === 0 && <p className="muted">All cards are shown.</p>}
      <ul>
        {hidden.map((key) => (
          <li key={key}>
            <p>
              <b>{CARDS[key].name}</b>
              <span>{CARDS[key].about}</span>
            </p>
            <button
              type="button"
              className="btn soft"
              data-add=""
              aria-label={`Add: ${CARDS[key].name}`}
              onClick={() => onAdd(key)}
            >
              Add
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
