// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { languageOf, spokenParts, voiceFor } from './speech.ts';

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
