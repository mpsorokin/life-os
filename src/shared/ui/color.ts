import type { CSSProperties } from 'react';

// Colour and share for CSS: --c and --p
export const color = (c: string, share?: number) =>
  ({
    '--c': c,
    ...(share === undefined ? {} : { '--p': `${share * 100}%` }),
  }) as CSSProperties;

export const shareStyle = (share: number) =>
  ({ '--p': `${share * 100}%` }) as CSSProperties;
