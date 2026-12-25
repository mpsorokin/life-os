import { Navigate, useParams, useSearchParams } from 'react-router';
import { pathTo } from '@/shared/config/index.ts';
import Completed from './Completed.tsx';
import GoalPage from './GoalPage.tsx';
import Milestones from './Milestones.tsx';
import Overview from './Overview.tsx';
import './goals.css';

// The roadmaps are a page of their own (src/pages/tree).
export default function GoalsPage() {
  const { id } = useParams();
  const asked = useSearchParams()[0].get('goal');
  if (id === 'milestones') return <Milestones />;
  if (id === 'completed') return <Completed />;
  if (id) return <GoalPage key={id} id={id} />;
  // Before 0.15 a goal had no page, its address was ?goal=id.
  return asked ? <Navigate to={pathTo.goal(asked)} replace /> : <Overview />;
}
