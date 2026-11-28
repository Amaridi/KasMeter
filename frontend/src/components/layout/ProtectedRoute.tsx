import { Navigate, Outlet } from 'react-router-dom';
import { useSession } from '@/app/session';

export function ProtectedRoute() {
  const { session } = useSession();
  return session ? <Outlet /> : <Navigate to="/connexion" replace />;
}
