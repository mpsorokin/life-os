import { isBoolean, oneOf, readFields } from '@/shared/lib/index.ts';

export const fontGroups = {
  Serif: [
    'Serif',
    'EB Garamond',
    'Libre Baskerville',
    'Lora',
    'Crimson Pro',
    'Cormorant Garamond',
    'Source Serif 4',
  ],
  Handwriting: [
    'Dancing Script',
    'Marck Script',
    'Caveat',
    'Shadows Into Light',
    'Kalam',
  ],
  'Sans-serif': ['Onest', 'System UI', 'Inter', 'Roboto', 'Open Sans'],
  Editorial: ['Playfair Display', 'Bodoni Moda', 'Merriweather'],
  Chinese: ['Noto Sans SC', 'Noto Serif SC', 'System CJK'],
  Monospace: ['Mono'],
} as const;
export type ReaderFont = (typeof fontGroups)[keyof typeof fontGroups][number];
export const papers = [
  'Auto',
  'White',
  'Ivory',
  'Paper',
  'Sepia',
  'Vintage',
  'Lined',
  'Séyès',
  'Grid',
  'Dotted',
  'Night',
  'AMOLED',
] as const;
export type Paper = (typeof papers)[number];
export function notebook(paper: Paper) {
  return ['Lined', 'Séyès', 'Grid', 'Dotted'].includes(paper);
}
export const inks = {
  Auto: 'var(--ink)',
  Black: 'light-dark(#111111, #ffffff)',
  'Soft black': 'light-dark(#282522, #f3efe9)',
  Graphite: 'light-dark(#444751, #c8cbd3)',
  Navy: 'light-dark(#193463, #bdd4ff)',
  Ballpoint: 'light-dark(#1746a1, #92bdff)',
  Brown: 'light-dark(#603a22, #efc39e)',
  Burgundy: 'light-dark(#812c43, #ffbbcb)',
  Forest: 'light-dark(#195439, #a4e5bf)',
};

// Label, bounds, step and unit shared by the controls and stored data checks.
export const ranges = {
  size: ['Font size', 16, 32, 1, 'px'],
  spacing: ['Line height', 1.3, 2.2, 0.05, ''],
  tracking: ['Letter spacing', -0.5, 2, 0.1, 'px'],
  paragraph: ['Paragraph spacing', 0, 2, 0.25, 'em'],
  headings: ['Heading scale', 80, 130, 5, '%'],
  width: ['Content width', 520, 960, 20, 'px'],
  padding: ['Page padding', 12, 64, 4, 'px'],
  gap: ['Column gap', 16, 64, 4, 'px'],
} as const;
const sides = ['Off', 'Left', 'Right'] as const;
type Side = (typeof sides)[number];
export type Preferences = Record<keyof typeof ranges, number> & {
  font: ReaderFont;
  theme: Paper;
  ink: keyof typeof inks;
  weight: 400 | 700;
  align: 'Left' | 'Justify';
  margin: Side;
  holes: Side;
  ruling: boolean;
  border: boolean;
  shadow: boolean;
  indent: boolean;
  dropCap: boolean;
  separators: boolean;
  columns: 1 | 2 | 3;
};
export const initialPreferences: Preferences = {
  font: 'Serif',
  size: 20,
  spacing: 1.75,
  width: 720,
  theme: 'Auto',
  tracking: 0,
  paragraph: 1,
  headings: 100,
  padding: 32,
  gap: 32,
  ink: 'Auto',
  weight: 400,
  align: 'Left',
  margin: 'Right',
  holes: 'Right',
  ruling: true,
  border: false,
  shadow: true,
  indent: false,
  dropCap: false,
  separators: false,
  columns: 1,
};
export type Preset = { name: string; prefs: Preferences };
function preset(
  name: string,
  font: ReaderFont,
  theme: Paper,
  options: Partial<Preferences> = {},
): Preset {
  return { name, prefs: { ...initialPreferences, font, theme, ...options } };
}
export const presets = [
  { name: 'Default', prefs: initialPreferences },
  preset('Classic Notebook', 'Dancing Script', 'Lined', {
    size: 25,
    ink: 'Ballpoint',
  }),
  preset('French Notebook', 'Marck Script', 'Séyès', { size: 24, ink: 'Navy' }),
  preset('Personal Diary', 'Caveat', 'Paper', { size: 26, ink: 'Brown' }),
  preset('Vocabulary Notebook', 'Kalam', 'Lined', { size: 22, ink: 'Forest' }),
  preset('Grammar Notebook', 'Lora', 'Grid', { ink: 'Navy' }),
  preset('Vintage Newspaper', 'Libre Baskerville', 'Vintage', {
    size: 18,
    width: 900,
    columns: 2,
    align: 'Justify',
    separators: true,
    dropCap: true,
  }),
  preset('Classic Book', 'EB Garamond', 'Ivory', {
    size: 23,
    padding: 52,
    indent: true,
    align: 'Justify',
  }),
  preset('Modern Magazine', 'Lora', 'White', { headings: 115, dropCap: true }),
  preset('Modern Minimal', 'Inter', 'Auto', { size: 18, shadow: false }),
  preset('Academic Reader', 'Source Serif 4', 'White', { width: 800 }),
  preset('Chinese Study', 'Noto Serif SC', 'White', { size: 24, spacing: 2 }),
];

function within(key: keyof typeof ranges) {
  const [, min, max] = ranges[key];
  return (value: unknown) =>
    typeof value === 'number' && value >= min && value <= max;
}
export function readPreferences(raw: unknown): Preferences {
  return readFields(raw, initialPreferences, {
    font: oneOf(...Object.values(fontGroups).flat()),
    theme: oneOf(...papers),
    ink: oneOf(...Object.keys(inks)),
    size: within('size'),
    spacing: within('spacing'),
    width: within('width'),
    tracking: within('tracking'),
    paragraph: within('paragraph'),
    headings: within('headings'),
    padding: within('padding'),
    gap: within('gap'),
    margin: oneOf(...sides),
    holes: oneOf(...sides),
    align: oneOf('Left', 'Justify'),
    weight: oneOf(400, 700),
    columns: oneOf(1, 2, 3),
    ruling: isBoolean,
    border: isBoolean,
    shadow: isBoolean,
    indent: isBoolean,
    dropCap: isBoolean,
    separators: isBoolean,
  });
}
