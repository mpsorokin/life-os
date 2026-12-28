import { noRules, type Rules } from '@/entities/reading/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { inWords } from '../model/labels.ts';
import type { Options } from '../model/options.ts';
import { RuleFields } from './RuleFields.tsx';

// The list behind it follows at once, the button only closes it.
export function FiltersDialog({
  rules,
  options,
  count,
  onChange,
  onClose,
}: {
  rules: Rules;
  options: Options;
  count: number;
  onChange: (rules: Rules) => void;
  onClose: () => void;
}) {
  return (
    <Dialog title="Filters" onClose={onClose}>
      <div className="library-sheet">
        <RuleFields rules={rules} options={options} onChange={onChange} />
        <div className="form-actions library-sheet-end">
          <button type="button" className="btn" onClick={onClose}>
            Show {inWords(count)}
          </button>
          <button
            type="button"
            className="btn soft"
            onClick={() => onChange(noRules)}
          >
            Clear all
          </button>
        </div>
      </div>
    </Dialog>
  );
}
