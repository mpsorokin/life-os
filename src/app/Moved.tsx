import { Navigate, useLocation, useParams } from 'react-router';

// An old address. The query and the hash go along, and the old entry in the
// history is replaced, so “Back” takes one step. `:view` in the new address is
// filled in from the old one.
export default function Moved({ to }: { to: string }) {
  const { view = '' } = useParams();
  const { search, hash } = useLocation();
  const pathname = to.replace('/:view', view && `/${view}`);
  return <Navigate to={{ pathname, search, hash }} replace />;
}
