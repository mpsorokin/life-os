import {
  entriesOfLine,
  hoursLabel,
  sumMinutes,
  type InvoiceLine,
  type Planner,
} from '@/entities/planner/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  invoice: string;
  line: InvoiceLine;
  onRemove: (free: boolean) => void;
  onClose: () => void;
}

// A line made of tracked time: what becomes of the time is asked first.
export default function RemoveLine(props: Props) {
  const { planner, invoice, line, onRemove, onClose } = props;
  const time = hoursLabel(sumMinutes(entriesOfLine(planner, invoice, line.id)));
  return (
    <Dialog title="Delete the line" onClose={onClose}>
      <p>
        “{line.title}” is made of {time} of tracked time. What to do with it?
      </p>
      <div className="form-actions">
        <button type="button" className="btn" onClick={() => onRemove(true)}>
          Bill it again later
        </button>
        <button
          type="button"
          className="btn soft"
          onClick={() => onRemove(false)}
        >
          Leave it billed
        </button>
        <button type="button" className="btn soft" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Dialog>
  );
}
