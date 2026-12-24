import { Navigate, useParams } from 'react-router';
import GoalsView from './GoalsView.tsx';
import YearDays from './YearDays.tsx';
import './year.css';

export default function YearPage() {
  const { view } = useParams();
  if (!view) return <YearDays />;
  if (view === 'goals') return <GoalsView />;
  return <Navigate to="/year" replace />;
}
