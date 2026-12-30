import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  hoursLabel,
  invoiceTotal,
  isOverdue,
  money,
  moneyTotal,
  sumMinutes,
  unbilledAmount,
  unbilledOf,
  useWholePlanner,
  type Project,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { dayAndMonth, toDay, useToday } from '@/shared/lib/index.ts';
import { color, EmptyCard, Icon } from '@/shared/ui/index.ts';
import { PlannerHead, usePlannerLink } from '@/widgets/section-tabs/index.ts';
import { addInvoice } from '../model/addInvoice.ts';
import NewInvoice from './NewInvoice.tsx';
import './invoices.css';

export default function InvoicesView() {
  const link = usePlannerLink();
  const today = useToday();
  const planner = useWholePlanner(today);
  const navigate = useNavigate();
  const [billed, setBilled] = useState<Project | null>(null);
  const createBlank = () =>
    void navigate(link(pathTo.invoice(addInvoice(toDay(Date.now())))));

  const waiting = moneyTotal(
    planner.invoices
      .filter((invoice) => !invoice.paid)
      .map((invoice) => ({
        amount: invoiceTotal(invoice),
        currency: invoice.currency,
      })),
  );
  const ready = planner.projects.filter(
    (project) => unbilledAmount(planner, project.id) > 0,
  );

  return (
    <>
      <PlannerHead
        planner={planner}
        work
        title="Invoices"
        about={waiting ? `Awaiting payment: ${waiting}` : 'Everything is paid.'}
        action={
          <button type="button" className="btn" onClick={createBlank}>
            Blank invoice
          </button>
        }
      />
      {ready.length > 0 && (
        <section className="invoice-ready" aria-label="Ready to bill">
          {ready.map((project) => {
            const hours = hoursLabel(
              sumMinutes(unbilledOf(planner, project.id)),
            );
            const amount = unbilledAmount(planner, project.id);
            return (
              <button
                type="button"
                key={project.id}
                className="tinted"
                style={color(project.color)}
                onClick={() => setBilled(project)}
              >
                <Icon name="plus" />
                <span>
                  <b>Invoice for “{project.name}”</b>
                  {hours}, {money(amount, project.currency)}
                </span>
              </button>
            );
          })}
        </section>
      )}
      {planner.invoices.length === 0 ? (
        <EmptyCard icon="file-text">
          No invoices yet. Track time on a project with a rate or create a blank
          invoice.
        </EmptyCard>
      ) : (
        <ul className="card invoices">
          {[...planner.invoices].reverse().map((invoice) => {
            const overdue = isOverdue(invoice, today);
            return (
              <li key={invoice.id}>
                <Link to={link(pathTo.invoice(invoice.id))}>
                  <span>
                    <b>{invoice.number || 'No number'}</b>
                    {[dayAndMonth(invoice.date), invoice.to.split('\n')[0]]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                  <em data-overdue={overdue || undefined}>
                    {invoice.paid
                      ? 'Paid'
                      : overdue
                        ? 'Overdue'
                        : 'Awaiting payment'}
                  </em>
                  <b>{money(invoiceTotal(invoice), invoice.currency)}</b>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {billed && (
        <NewInvoice
          planner={planner}
          project={billed}
          onClose={() => setBilled(null)}
        />
      )}
    </>
  );
}
