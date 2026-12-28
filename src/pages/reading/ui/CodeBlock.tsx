import { useEffect, useRef, useState, type ReactNode } from 'react';
import { copyText } from '@/shared/lib/index.ts';
import { Icon, showToast } from '@/shared/ui/index.ts';

const SHOWN = 2000; // ms

// A block of code with a button that copies it. The button stands outside of what
// scrolls, so a long line does not carry it away.
export function CodeBlock({ children }: { children?: ReactNode }) {
  const block = useRef<HTMLPreElement>(null);
  const [copies, setCopies] = useState(0); // 0: nothing was copied just now
  useEffect(() => {
    if (copies === 0) return;
    const timer = setTimeout(() => setCopies(0), SHOWN);
    return () => clearTimeout(timer);
  }, [copies]);
  const copy = async () => {
    // Markdown ends every block with an empty line.
    const text = block.current?.textContent.replace(/\n$/, '') ?? '';
    if (await copyText(text)) setCopies((count) => count + 1);
    else showToast('The browser did not let the code be copied');
  };
  const label = copies > 0 ? 'Copied' : 'Copy code';
  return (
    <div className="reader-code">
      <pre ref={block}>{children}</pre>
      <button
        type="button"
        className="icon-button"
        title={label}
        aria-label={label}
        data-copied={copies > 0 || undefined}
        onClick={() => void copy()}
      >
        <Icon name={copies > 0 ? 'check' : 'copy'} />
      </button>
    </div>
  );
}
