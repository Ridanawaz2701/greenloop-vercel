import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import StateBox from './StateBox.jsx';
import ForbiddenPage from '../pages/ForbiddenPage.jsx';

/** Route guard: not logged in -> login page (and back afterwards); wrong role -> a clear 403 page. */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <StateBox kind="loading" title="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, needLogin: true }} />;
  if (roles && !roles.includes(user.role)) return <ForbiddenPage allowed={roles} role={user.role} />;
  return children;
}
