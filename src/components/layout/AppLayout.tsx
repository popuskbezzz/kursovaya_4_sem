import { Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { fetchTransactions } from '@/app/store/slices/transactionsSlice';
import { fetchCategories } from '@/app/store/slices/categoriesSlice';
import { fetchGoals } from '@/app/store/slices/goalsSlice';
import { fetchUsers } from '@/app/store/slices/authSlice';
import { selectTheme } from '@/app/store/selectors';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { Header } from './Header';
import { ToastContainer } from '@/components/ui/Toast';
import styles from './AppLayout.module.css';

export function AppLayout() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector(selectTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    dispatch(fetchUsers());
    dispatch(fetchTransactions());
    dispatch(fetchCategories());
    dispatch(fetchGoals());
  }, [dispatch]);

  return (
    <div className={styles.layout}>
      <Sidebar />
      <div className={styles.main}>
        <Header />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <ToastContainer />
    </div>
  );
}
