import { Navigate, useLocation } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';

// Keep saved workout links and shortcuts from previously installed PWAs.
export default function LegacyGymLink() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: PATHS.gym, search, hash }} replace />;
}
