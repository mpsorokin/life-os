import type { ComponentProps } from 'react';
import { Icon } from './Icon.tsx';
import type { IconName } from './iconPaths.tsx';

interface Props extends Omit<
  ComponentProps<'button'>,
  'aria-label' | 'children'
> {
  icon: IconName;
  label: string; // what it does and to what: a picture alone says nothing aloud
}

// A round button with a picture alone, 44px to tap
export function IconButton({ icon, label, className, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      className={className ? `icon-button ${className}` : 'icon-button'}
      aria-label={label}
    >
      <Icon name={icon} />
    </button>
  );
}
