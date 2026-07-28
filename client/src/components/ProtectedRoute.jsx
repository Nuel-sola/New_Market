import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// This is a UX convenience (redirect before a confusing blank page), NOT the
// real security boundary. The real boundary is requireRole() on the server --
// see server/middleware/auth.js. Never rely on this alone.
export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
