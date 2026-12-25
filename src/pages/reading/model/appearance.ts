import type { CSSProperties } from 'react';
import {
  fontGroups,
  inks,
  notebook,
  type Preferences,
  type ReaderFont,
} from '@/entities/reading/index.ts';

const cjk = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const localFonts: Partial<Record<ReaderFont, string>> = {
  Serif: 'Georgia, "Songti SC", SimSun, serif',
  Onest: '"Onest Variable", ' + cjk,
  Mono: 'ui-monospace, Consolas, monospace',
  Caveat: 'Caveat, cursive',
  'System UI': 'system-ui, sans-serif',
  'System CJK': cjk,
};
export const handwriting = (font: ReaderFont) =>
  fontGroups.Handwriting.some((f) => f === font);
export function fontFamily(font: ReaderFont) {
  if (localFonts[font]) return localFonts[font];
  const fallback = handwriting(font)
    ? 'Caveat, cursive'
    : fontGroups['Sans-serif'].some((f) => f === font) ||
        font === 'Noto Sans SC'
      ? cjk
      : localFonts.Serif;
  return '"' + font + '", ' + fallback;
}
export function webFont(font: ReaderFont) {
  if (localFonts[font]) return null;
  const weights = fixedWeight(font) ? '' : ':wght@400;700';
  return (
    'https://fonts.googleapis.com/css2?family=' +
    font.replaceAll(' ', '+') +
    weights +
    '&display=swap'
  );
}
export const fixedWeight = (font: ReaderFont) =>
  ['Caveat', 'Marck Script', 'Shadows Into Light'].includes(font);

export function sheetProps(p: Preferences) {
  const ruled = notebook(p.theme);
  const style = {
    '--measure': p.width + 'px',
    '--pad': p.padding + 'px',
    '--paragraph': p.paragraph + 'em',
    '--heading': p.headings / 100,
    '--columns': ruled ? 1 : p.columns,
    '--gutter': p.gap + 'px',
    '--text-ink': inks[p.ink],
    '--alignment': p.align === 'Left' ? 'left' : 'justify',
    '--indent': p.indent ? '1.4em' : '0',
    fontFamily: fontFamily(p.font),
    fontSize: p.size,
    fontWeight: fixedWeight(p.font) ? 400 : p.weight,
    letterSpacing: p.tracking + 'px',
    lineHeight: p.spacing,
  } as CSSProperties;
  return {
    className: 'reader-sheet',
    'data-paper': p.theme,
    'data-ruling': ruled && p.ruling,
    'data-margin': ruled ? p.margin : 'Off',
    'data-holes': ruled ? p.holes : 'Off',
    'data-border': p.border,
    'data-shadow': p.shadow,
    'data-drop': !ruled && p.dropCap,
    'data-separators': !ruled && p.separators,
    style,
  };
}

const samples: Record<string, [string, string]> = {
  fr: ['Le journal', 'Une belle journée commence par une nouvelle aventure.'],
  zh: ['新的一天', '今天是一个学习新知识的好日子。'],
  ru: ['Новый день', 'Каждая книга открывает нам целый мир.'],
  uk: ['Новий день', 'Кожна книга відкриває нам цілий світ.'],
};
export function sampleText(language: string) {
  return (
    samples[language.split('-')[0] ?? ''] ?? [
      'The journal',
      'The world is full of stories waiting to be discovered.',
    ]
  );
}
