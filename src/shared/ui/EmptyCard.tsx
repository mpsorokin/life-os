import type { ReactNode } from 'react';
import { Icon } from './Icon.tsx';
import type { IconName } from './iconPaths.tsx';
import './emptyCard.css';

// Stands where a list would be: what is missing and what to do about it
export function EmptyCard(props: { icon: IconName; children: ReactNode }) {
  return (
    <div className="card empty-card">
      <Icon name={props.icon} />
      <p>{props.children}</p>
    </div>
  );
}
