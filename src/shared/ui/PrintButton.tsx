import { printPage } from '@/shared/lib/index.ts';
import { Icon } from './Icon.tsx';

// `name` becomes the name of the PDF file.
export function PrintButton({ name }: { name: string }) {
  return (
    <button
      type="button"
      className="icon-button print-button"
      title="Print or PDF"
      aria-label="Print or PDF"
      onClick={() => printPage(name)}
    >
      <Icon name="printer" />
    </button>
  );
}
