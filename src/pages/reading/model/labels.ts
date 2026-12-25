const names = new Intl.DisplayNames(['en'], { type: 'language' });
export const language = (code: string) => names.of(code) ?? code;
export const category = (name: string) =>
  name.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase());
export const percent = (position: number) => Math.round(position * 100) + '%';
