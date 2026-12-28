import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/shared/ui/index.ts';

// Several values of one rule, behind a button of the catalogue
export function CheckMenu({
  label,
  options,
  chosen,
  onToggle,
}: {
  label: string;
  options: readonly (readonly [value: string, name: string])[];
  chosen: readonly string[];
  onToggle: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    // Safari does not focus a pressed button, so a blur alone would not be enough.
    const onOutside = (event: Event) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target))
        setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('focusin', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('focusin', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className="library-menu" ref={menu}>
      <button
        ref={button}
        className="library-button"
        aria-expanded={open}
        data-chosen={chosen.length > 0}
        onClick={() => setOpen(!open)}
      >
        {label}
        {chosen.length > 0 && ` · ${chosen.length}`}
        <Icon name="chevron-down" />
      </button>
      {open && (
        <div className="library-options" role="group" aria-label={label}>
          {options.map(([value, name]) => (
            <label key={value} className="form-check">
              <input
                type="checkbox"
                checked={chosen.includes(value)}
                onChange={() => onToggle(value)}
              />
              {name}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
