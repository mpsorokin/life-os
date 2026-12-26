// The vocabulary and what follows it, or the sources if they come first
const NOTES =
  /^(advanced vocab|vocab|glossary|lexique|sources?\b|english translation|生词|词汇|拼音)/i;

// Without numbers of sources and pictures
export const plainText = (block: Element) =>
  block.textContent
    .replace(/\[\d+\]|\p{Extended_Pictographic}|\p{Regional_Indicator}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

// The heading where the text ends and the study notes start
export const notesOf = (article: HTMLElement) =>
  Array.from(article.querySelectorAll<HTMLElement>('h2,h3,h4,h5,h6')).find(
    (heading) => NOTES.test(plainText(heading)),
  );

// How much of the text is read at a place in the whole document. `scale` is how
// many times the way through the document is longer than the way through its text.
export const shareRead = (position: number, scale: number) =>
  position === 0 ? 0 : Math.min(1, position * scale);
