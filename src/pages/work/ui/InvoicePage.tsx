import { Link, Navigate, useNavigate } from 'react-router';
import {
  changePlanner,
  changeWithUndo,
  removeInvoice,
  saveInvoice,
  usePlanner,
  type Invoice,
} from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { printPage, useToday } from '@/shared/lib/index.ts';
import { Icon, PageHead } from '@/shared/ui/index.ts';
import InvoiceForm from './InvoiceForm.tsx';
import InvoiceSheet from './InvoiceSheet.tsx';
import './invoices.css';

// The form on the left, the sheet that goes to print on the right
export default function InvoicePage({ id }: { id: string }) {
  const planner = usePlanner(useToday());
  const navigate = useNavigate();
  const invoice = planner.invoices.find((item) => item.id === id);
  if (!invoice) return <Navigate to={PATHS.invoices} replace />;

  // Always change the saved invoice: the one here may be a moment old.
  const patch = (change: Partial<Invoice>) =>
    changePlanner((p) => {
      const saved = p.invoices.find((item) => item.id === id);
      return saved ? saveInvoice(p, { ...saved, ...change }) : p;
    });
  const remove = () => {
    changeWithUndo(
      (p) => removeInvoice(p, id),
      `Invoice ${invoice.number} deleted, its time can be billed again`,
    );
    void navigate(PATHS.invoices);
  };

  return (
    <>
      <PageHead title={<>Invoice {invoice.number}</>} noPrint>
        <Link className="btn soft invoice-back" to={PATHS.invoices}>
          All invoices
        </Link>
        <button
          type="button"
          className="btn invoice-print"
          onClick={() => printPage(`Invoice ${invoice.number}`)}
        >
          <Icon name="printer" />
          Print or PDF
        </button>
      </PageHead>
      <div className="invoice">
        <InvoiceForm invoice={invoice} onChange={patch} onRemove={remove} />
        <InvoiceSheet invoice={invoice} />
      </div>
    </>
  );
}
