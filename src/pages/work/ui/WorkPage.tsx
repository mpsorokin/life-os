import { Navigate, useParams } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';
import BoardView from './BoardView.tsx';
import InvoicePage from './InvoicePage.tsx';
import InvoicesView from './InvoicesView.tsx';
import ProjectsView from './ProjectsView.tsx';
import TimeView from './TimeView.tsx';
import './work.css';

export default function WorkPage() {
  const { view, id } = useParams();
  if (!view) return <BoardView />;
  if (view === 'invoices')
    return id ? <InvoicePage key={id} id={id} /> : <InvoicesView />;
  if (view === 'projects' && !id) return <ProjectsView />;
  if (view === 'time' && !id) return <TimeView />;
  return <Navigate to={PATHS.work} replace />;
}
