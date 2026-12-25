import { storedValue } from '@/shared/lib/index.ts';

export const ACCENTS = {
  brick: { name: 'Terracotta', color: '#b8432b' },
  berry: { name: 'Raspberry', color: '#a3263f' },
  pine: { name: 'Pine', color: '#2f6655' },
  violet: { name: 'Violet', color: '#5b3fa6' },
} as const;

export type Accent = keyof typeof ACCENTS;

const isAccent = (raw: unknown): raw is Accent =>
  typeof raw === 'string' && Object.hasOwn(ACCENTS, raw);

export const accentStore = storedValue<Accent>('accent', (raw) =>
  isAccent(raw) ? raw : 'brick',
);
