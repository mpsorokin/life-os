import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import {
  changePlanner,
  changeWithUndo,
  entriesOfLine,
  hasLooseTime,
  isNumberTaken,
  removeInvoice,
  removeLine,
  saveInvoice,
  usePlanner,
  type Invoice,
  type InvoiceLine,
} from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { useToday } from '@/shared/lib/index.ts';
import { PrintButton } from '@/shared/ui/index.ts';
import { PlannerHead, usePlannerLink } from '@/widgets/section-tabs/index.ts';
import InvoiceForm from './InvoiceForm.tsx';
import InvoiceSheet from './InvoiceSheet.tsx';
import RemoveLine from './RemoveLine.tsx';
import './invoices.css';

// The form on the left, the sheet that goes to print on the right
export default function InvoicePage({ id }: { id: string }) {
  const link = usePlannerLink();
  const planner = usePlanner(useToday());
  const navigate = useNavigate();
  const [removing, setRemoving] = useState<InvoiceLine | null>(null);
  const invoice = planner.invoices.find((item) => item.id === id);
  if (!invoice) return <Navigate to={link(PATHS.invoices)} replace />;
  const title = `Invoice ${invoice.number}`;
  const client = invoice.to.trim().split('\n')[0];

  // Always change the saved invoice: the one here may be a moment old.
  const patch = (change: Partial<Invoice>) =>
    changePlanner((p) => {
      const saved = p.invoices.find((item) => item.id === id);
      return saved ? saveInvoice(p, { ...saved, ...change }) : p;
    });
  const dropLine = (line: InvoiceLine, free: boolean, about = '') => {
    setRemoving(null);
    changeWithUndo(
      (p) => removeLine(p, id, line.id, free),
      `Line deleted${about}`,
    );
  };
  const askLine = (line: InvoiceLine) => {
    if (entriesOfLine(planner, id, line.id).length > 0) setRemoving(line);
    else
      dropLine(
        line,
        false,
        line.unit === 'h' && hasLooseTime(planner, id)
          ? '. Its time stays billed: an older invoice does not say which it was'
          : '',
      );
  };
  const remove = () => {
    changeWithUndo(
      (p) => removeInvoice(p, id),
      `Invoice ${invoice.number} deleted, its time can be billed again`,
    );
    void navigate(link(PATHS.invoices));
  };

  return (
    <>
      <PlannerHead
        planner={planner}
        work
        title={title}
        noPrint
        action={<PrintButton name={client ? `${title}, ${client}` : title} />}
      >
        <Link className="btn soft invoice-back" to={link(PATHS.invoices)}>
          All invoices
        </Link>
      </PlannerHead>
      <div className="invoice">
        <InvoiceForm
          invoice={invoice}
          isTaken={isNumberTaken(planner, invoice)}
          onChange={patch}
          onRemoveLine={askLine}
          onRemove={remove}
        />
        <InvoiceSheet invoice={invoice} />
      </div>
      {removing && (
        <RemoveLine
          planner={planner}
          invoice={id}
          line={removing}
          onRemove={(free) =>
            dropLine(
              removing,
              free,
              free
                ? ', its time can be billed again'
                : ', its time stays billed',
            )
          }
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
