import { notesOf, plainText } from './studyNotes.ts';

// The title and the text up to the vocabulary, a sentence in each part. Short
// parts can be moved between, and some browsers stop in the middle of a long one.
export function spokenParts(article: HTMLElement, language: string): string[] {
  const sentences = new Intl.Segmenter(language, { granularity: 'sentence' });
  const notes = notesOf(article);
  const parts: string[] = [];
  for (const block of article.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li')) {
    if (block === notes) break;
    if (block.tagName !== 'H1' && block.closest('header')) continue;
    if (block.parentElement?.closest('li')) continue; // said with its item
    for (const { segment } of sentences.segment(plainText(block)))
      if (/[\p{L}\p{N}]/u.test(segment)) parts.push(segment.trim());
  }
  return parts;
}

const ANCHOR = 80; // letters of a sentence that are kept to find it again

export const anchorOf = (part: string) => part.slice(0, ANCHOR);

// Where to go on. The text may have been corrected since: the same sentence is looked
// for by its words, the nearest one of those that repeat. If the sentence itself was
// rewritten, its number holds only while there are as many sentences.
export function resumeAt(
  parts: string[],
  heard: { part: number; of: number; text?: string } | undefined,
): number {
  if (!heard) return 0;
  const { part, of, text } = heard;
  const [nearest] = parts
    .flatMap((other, i) => (text && anchorOf(other) === text ? [i] : []))
    .sort((a, b) => Math.abs(a - part) - Math.abs(b - part));
  return nearest ?? (of === parts.length ? part : 0);
}

// An explanation in English inside a Chinese lesson
export const languageOf = (part: string, language: string) =>
  language.startsWith('zh') && !/\p{Script=Han}/u.test(part) ? 'en' : language;

// The accent to look for first: another Chinese voice may speak Cantonese
const ACCENTS: Record<string, string> = {
  en: 'en-GB',
  fr: 'fr-FR',
  zh: 'zh-CN',
};
// Robotic voices that Apple lists before the good ones
const ROBOTIC = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;

type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>;

export function voiceFor<T extends Voice>(
  voices: T[],
  language: string,
): T | undefined {
  const base = language.split('-')[0] ?? language;
  const accent = ACCENTS[language] ?? language;
  const tag = (voice: T) => voice.lang.replace('_', '-'); // Android: fr_FR
  const score = (voice: T) =>
    (tag(voice) === accent ? 8 : 0) +
    (ROBOTIC.test(voice.name) ? 0 : 4) +
    (/natural|premium|enhanced/i.test(voice.name) ? 2 : 0) +
    (voice.localService ? 1 : 0);
  return voices
    .filter((voice) => tag(voice).split('-')[0] === base)
    .sort((a, b) => score(b) - score(a))[0];
}
