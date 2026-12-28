import { useEffect } from 'react';

// “Rome: a day?” → “Rome – a day”: what a file name cannot have is not left to the
// browser, which puts underscores there.
export const fileTitle = (name: string) =>
  name
    .replace(/\s*:\s+/g, ' – ')
    .replace(/[\\/:|]/g, '-')
    .replace(/\s*\?|[*"<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// Names what the page prints. Browsers suggest the title of the page as the name of the
// PDF file, so it is there for as long as the page is open: the print command of the
// browser gives the same name as the button. The tab is called by it too.
export function usePrintName(name: string): void {
  useEffect(() => {
    const before = document.title;
    document.title = fileTitle(name);
    return () => {
      document.title = before;
    };
  }, [name]);
}
