// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { languageOf, resumeAt, spokenParts, voiceFor } from './speech.ts';

function article(html: string) {
  const element = document.createElement('article');
  element.innerHTML = html;
  return element;
}

it('says the title and the text, and stops at the vocabulary', () => {
  const text = article(`
    <header><p>French · B1</p><h1>Le marché</h1></header>
    <h2>🇫🇷 À Lyon</h2>
    <div><p>Il pleut. [1] Léa sort !</p><ul><li><p>Du pain</p></li></ul></div>
    <h2>Vocabulaire français–anglais</h2>
    <p>le pain — bread</p>`);
  expect(spokenParts(text, 'fr')).toEqual([
    'Le marché',
    'À Lyon',
    'Il pleut.',
    'Léa sort !',
    'Du pain',
  ]);
});

it.each([
  'Advanced Vocabulary: B2 to C1',
  'Lexique — French → English',
  'Sources et repères culturels',
  '拼音 — Pinyin',
  '生词',
])('takes %s for study notes', (heading) => {
  const text = article(`<h1>A</h1><h2>${heading}</h2><p>No.</p>`);
  expect(spokenParts(text, 'en')).toEqual(['A']);
});

it('splits Chinese, and reads its English notes in English', () => {
  const text = article('<h1>早上</h1><p>我喝茶。你呢？ Tea time.</p>');
  const parts = spokenParts(text, 'zh');
  expect(parts).toEqual(['早上', '我喝茶。', '你呢？', 'Tea time.']);
  expect(parts.map((part) => languageOf(part, 'zh'))).toEqual([
    'zh',
    'zh',
    'zh',
    'en',
  ]);
});

it('picks a voice of the language, with the usual accent first', () => {
  const voice = (lang: string, name = lang, localService = true) => ({
    lang,
    name,
    localService,
  });
  const voices = [
    voice('zh-HK'),
    voice('zh_CN'),
    voice('fr-CA', 'Natural'),
    voice('fr-FR', 'Eddy'),
    voice('fr-FR', 'Thomas'),
    voice('fr-FR', 'Denise Natural', false),
  ];
  expect(voiceFor(voices, 'zh')?.lang).toBe('zh_CN');
  expect(voiceFor(voices, 'fr')?.name).toBe('Denise Natural');
  expect(voiceFor(voices, 'ru')).toBeUndefined();
});

it('goes on from the same sentence after the text was corrected', () => {
  const heard = { part: 2, of: 4, text: 'Two.' };
  expect(resumeAt(['Title', 'One.', 'Two.', 'Three.'], heard)).toBe(2);
  expect(resumeAt(['Title', 'New.', 'One.', 'Two.', 'Three.'], heard)).toBe(3);
  // Of two alike the nearest one
  expect(resumeAt(['Two.', 'One.', 'New.', 'Two.', 'End.'], heard)).toBe(3);
  // The sentence itself was rewritten
  expect(resumeAt(['Title', 'One.', '2.', 'Three.'], heard)).toBe(2);
  expect(resumeAt(['Title', 'One.'], heard)).toBe(0);
  // Kept before the words were
  expect(resumeAt(['Title', 'One.', 'Two.'], { part: 1, of: 3 })).toBe(1);
  expect(resumeAt(['Title', 'One.'], undefined)).toBe(0);
});
