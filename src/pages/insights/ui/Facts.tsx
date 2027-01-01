import { Icon } from '@/shared/ui/index.ts';
import { NO_DATA, type Fact } from '../model/facts.ts';
import Records from './Records.tsx';

interface Props {
  facts: Fact[];
  others?: Fact[]; // opened from elsewhere on the page
  show: string | null;
  onShow: (id: string | null) => void;
}

// The main numbers of a group. Each one opens the entries it is made of.
export default function Facts({ facts, others = [], show, onShow }: Props) {
  const opened = [...facts, ...others].find(({ id }) => id === show);
  const missing = facts.filter((fact) => fact.value === null && !fact.none);
  const available = facts.filter((fact) => fact.value !== null || fact.none);
  const card = (fact: Fact) => (
    <section className="card" key={fact.id} aria-label={fact.name}>
      <h2>{fact.name}</h2>
      <p className="fact-value" data-none={fact.value === null || undefined}>
        {fact.value ?? fact.none ?? NO_DATA}
      </p>
      {fact.about && <p className="muted">{fact.about}</p>}
      <button
        type="button"
        className="add"
        aria-label={`${fact.name}: entries, ${fact.rows.length}`}
        onClick={() => onShow(fact.id)}
      >
        <Icon name="file-text" />
        Entries: {fact.rows.length}
      </button>
    </section>
  );
  return (
    <>
      {available.length > 0 && (
        <div className="facts">{available.map(card)}</div>
      )}
      {missing.length > 0 && (
        <details className="missing-facts">
          <summary>
            {NO_DATA} ({missing.length}) ·{' '}
            {missing.map((f) => f.name).join(', ')}
          </summary>
          <div className="facts">{missing.map(card)}</div>
        </details>
      )}
      {opened && <Records fact={opened} onClose={() => onShow(null)} />}
    </>
  );
}
