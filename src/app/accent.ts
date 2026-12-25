import { storedValue } from '@/shared/lib/index.ts';

// The keys are stored on devices: a palette may be renamed, its key may not.
export const ACCENTS = {
  brick: { name: 'Terracotta', color: '#b8432b' },
  berry: { name: 'Raspberry', color: '#a3263f' },
  pine: { name: 'Forest', color: '#2f6655' },
  violet: { name: 'Lavender', color: '#5b3fa6' },
  ocean: { name: 'Ocean', color: '#3269a8' },
  espresso: { name: 'Espresso', color: '#765143' },
  graphite: { name: 'Graphite', color: '#41454d' },
  sakura: { name: 'Sakura', color: '#b05577' },
} as const;

export type Accent = keyof typeof ACCENTS;

const isAccent = (raw: unknown): raw is Accent =>
  typeof raw === 'string' && Object.hasOwn(ACCENTS, raw);

export const DEFAULT_ACCENT: Accent = 'brick';

export const accentStore = storedValue<Accent>('accent', (raw) =>
  isAccent(raw) ? raw : DEFAULT_ACCENT,
);
