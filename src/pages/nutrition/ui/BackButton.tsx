import type { ReactNode } from 'react';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  onClick: () => void;
  children: ReactNode;
}

export default function BackButton({ onClick, children }: Props) {
  return (
    <button type="button" className="add" onClick={onClick}>
      <Icon name="chevron-left" />
      {children}
    </button>
  );
}
