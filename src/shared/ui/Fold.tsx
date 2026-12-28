import { useState, type ReactNode } from 'react';
import './fold.css';

interface Props {
  title: ReactNode;
  children: () => ReactNode; // called only once it is open
}

// Something long behind one line. A closed `details` keeps all of its content in the
// page, so years of rows would be drawn again with every change and never seen.
export function Fold({ title, children }: Props) {
  const [isOpen, setOpen] = useState(false);
  return (
    <details
      className="as-table"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{title}</summary>
      {isOpen && children()}
    </details>
  );
}
