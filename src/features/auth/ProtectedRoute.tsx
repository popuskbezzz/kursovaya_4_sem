import { Navigate } from 'react-router-dom';
import { useAppSelector } from '@/app/store/hooks';
import { selectCurrentUser } from '@/app/store/selectors';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const currentUser = useAppSelector(selectCurrentUser);

  // Проверяем также localStorage напрямую на случай, если store ещё не синхронизирован
  const storedUserId = localStorage.getItem('budget_app_userId');

  if (!currentUser && !storedUserId) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
