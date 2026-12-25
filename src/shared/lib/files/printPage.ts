// Opens the print dialog, where the page can be saved as a PDF.
// Browsers suggest the page title as the file name.
export function printPage(name: string): void {
  const before = document.title;
  document.title = name;
  window.addEventListener(
    'afterprint',
    () => {
      document.title = before;
    },
    { once: true },
  );
  window.print();
}
