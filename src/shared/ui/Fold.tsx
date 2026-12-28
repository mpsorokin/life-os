import { useState, type ReactNode } from 'react';
import './fold.css';

interface Props {
  title: ReactNode;
  className?: string;
  open?: boolean; // only at first, then it is up to the user
  children: () => ReactNode; // called only once it is open
}

// Something long behind one line. A closed `details` keeps all of its content in the
// page, so years of rows would be drawn again with every change and never seen.
export function Fold({ title, className, open = false, children }: Props) {
  const [isOpen, setOpen] = useState(open);
  return (
    <details
      className={className ? `fold ${className}` : 'fold'}
      open={isOpen}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{title}</summary>
      {isOpen && children()}
    </details>
  );
}
