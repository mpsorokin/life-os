import { usePrintName } from '@/shared/lib/index.ts';
import { IconButton } from './IconButton.tsx';

// Opens the print dialog, where the page can be saved as a PDF. `name` becomes the name
// of the file.
export function PrintButton({ name }: { name: string }) {
  usePrintName(name);
  return (
    <IconButton
      icon="printer"
      label="Print or PDF"
      className="print-button"
      title="Print or PDF"
      onClick={() => window.print()}
    />
  );
}
