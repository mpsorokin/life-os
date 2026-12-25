import { Link, Navigate, useNavigate } from 'react-router';
import {
  changePlanner,
  changeWithUndo,
  removeInvoice,
  saveInvoice,
  usePlanner,
  type Invoice,
} from '@/entities/planner/index.ts';
import { printPage, toDay, useNow } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import InvoiceForm from './InvoiceForm.tsx';
import InvoiceSheet from './InvoiceSheet.tsx';
import './invoices.css';

// The form on the left, the sheet that goes to print on the right
export default function InvoicePage({ id }: { id: string }) {
  const planner = usePlanner(toDay(useNow()));
  const navigate = useNavigate();
  const invoice = planner.invoices.find((item) => item.id === id);
  if (!invoice) return <Navigate to="/work/invoices" replace />;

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
    void navigate('/work/invoices');
  };

  return (
    <>
      <div className="page-head" data-noprint>
        <h1>Invoice {invoice.number}</h1>
        <div className="head-actions">
          <Link className="btn soft invoice-back" to="/work/invoices">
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
        </div>
      </div>
      <div className="invoice">
        <InvoiceForm invoice={invoice} onChange={patch} onRemove={remove} />
        <InvoiceSheet invoice={invoice} />
      </div>
    </>
  );
}
