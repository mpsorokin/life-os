import { usePrintName } from '@/shared/lib/index.ts';
import { Icon } from './Icon.tsx';

// Opens the print dialog, where the page can be saved as a PDF. `name` becomes the name
// of the file.
export function PrintButton({ name }: { name: string }) {
  usePrintName(name);
  return (
    <button
      type="button"
      className="icon-button print-button"
      title="Print or PDF"
      aria-label="Print or PDF"
      onClick={() => window.print()}
    >
      <Icon name="printer" />
    </button>
  );
}
