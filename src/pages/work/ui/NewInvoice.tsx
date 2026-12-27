import { useNavigate } from 'react-router';
import {
  createInvoice,
  invoiceTotal,
  lineAmount,
  money,
  type Planner,
  type Project,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { addInvoice } from '../model/addInvoice.ts';
import './invoices.css';

interface Props {
  planner: Planner;
  project: Project;
  onClose: () => void;
}

// What an invoice for a project would have in it. Until Create nothing is stored, and
// the time can still be billed.
export default function NewInvoice({ planner, project, onClose }: Props) {
  const navigate = useNavigate();
  const today = toDay(useNow());
  const invoice = createInvoice(planner, '', today, project.id).invoices.at(-1);
  if (!invoice) return null;
  const { number, lines, currency } = invoice;
  const create = () => {
    onClose(); // first, so a second press finds no button
    void navigate(pathTo.invoice(addInvoice(today, project.id)));
  };
  return (
    <Dialog title={`Invoice for “${project.name}”`} onClose={onClose}>
      <p className="muted">
        {[`Number ${number}`, project.client].filter(Boolean).join(', ')}. The
        time below will be marked as billed.
      </p>
      <table className="invoice-preview">
        <thead>
          <tr>
            <th scope="col">Work</th>
            <th scope="col">Hours</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.id}>
              <th scope="row">{line.title}</th>
              <td>{line.quantity.toLocaleString('en')}</td>
              <td>{money(lineAmount(line), currency)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>
              {lines
                .reduce((sum, { quantity }) => sum + quantity, 0)
                .toLocaleString('en')}
            </td>
            <td>{money(invoiceTotal(invoice), currency)}</td>
          </tr>
        </tfoot>
      </table>
      <div className="form-actions">
        <button type="button" className="btn" onClick={create}>
          Create the invoice
        </button>
        <button type="button" className="btn soft" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Dialog>
  );
}
