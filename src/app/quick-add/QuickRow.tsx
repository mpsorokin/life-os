import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon, type IconName } from '@/shared/ui/index.ts';

interface Props {
  icon: IconName;
  name: string;
  value: string;
  isOpen: boolean;
  onToggle: () => void;
  news: string | null; // what the text says instead of the value set by hand
  mine: string; // that value, as its button names it
  onTake: () => void;
  onKeep: () => void;
  children: ReactNode; // the fields, while it is open
}

// One part of what will be added. A press opens its fields under it.
export function QuickRow(props: Props) {
  const { icon, name, value, isOpen, news, children } = props;
  // Above a keyboard there is little room: the fields come into it.
  const fields = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (isOpen) fields.current?.scrollIntoView({ block: 'nearest' });
  }, [isOpen]);
  return (
    <div role="group" aria-label={name}>
      <button
        type="button"
        className="quick-row"
        aria-expanded={isOpen}
        onClick={props.onToggle}
      >
        <Icon name={icon} />
        <span>{name}</span> <b>{value}</b>
        <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />
      </button>
      {news !== null && (
        <div className="quick-news" role="status">
          The text now says otherwise. Which one?
          <div className="pills">
            <button type="button" onClick={props.onTake}>
              Use {news}
            </button>
            <button type="button" onClick={props.onKeep}>
              Keep {props.mine}
            </button>
          </div>
        </div>
      )}
      {isOpen && (
        <div ref={fields} className="quick-fields">
          {children}
        </div>
      )}
    </div>
  );
}
