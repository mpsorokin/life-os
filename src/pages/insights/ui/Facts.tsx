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
  return (
    <>
      <div className="facts">
        {facts.map((fact) => (
          <section className="card" key={fact.id} aria-label={fact.name}>
            <h2>{fact.name}</h2>
            <p
              className="fact-value"
              data-none={fact.value === null || undefined}
            >
              {fact.value ?? fact.none ?? NO_DATA}
            </p>
            {(fact.about || fact.versus) && (
              <p className="muted">
                {fact.about}
                {fact.versus && (
                  <span className="versus">
                    {fact.about && '. '}
                    {fact.versus}
                  </span>
                )}
              </p>
            )}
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
        ))}
      </div>
      {opened && <Records fact={opened} onClose={() => onShow(null)} />}
    </>
  );
}
