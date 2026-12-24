import type { CSSProperties } from 'react';

// Цвет и доля для CSS: --c и --p
export const color = (c: string, share?: number) =>
  ({
    '--c': c,
    ...(share === undefined ? {} : { '--p': `${share * 100}%` }),
  }) as CSSProperties;

export const shareStyle = (share: number) =>
  ({ '--p': `${share * 100}%` }) as CSSProperties;
