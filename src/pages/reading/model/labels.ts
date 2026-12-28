const names = new Intl.DisplayNames(['en'], { type: 'language' });
// The code may come from the address, and a wrong one throws.
export function language(code: string): string {
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}
export const category = (name: string) =>
  name.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase());
export const percent = (position: number) => Math.round(position * 100) + '%';
export const inWords = (count: number) =>
  `${count.toLocaleString('en')} ${count === 1 ? 'document' : 'documents'}`;
export const topicName = (topic: string) =>
  topic === 'ai' ? 'AI' : category(topic);
