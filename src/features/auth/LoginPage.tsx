import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { fetchUsers, loginUser } from '@/app/store/slices/authSlice';
import { selectCurrentUser } from '@/app/store/selectors';
import type { User } from '@/types';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import styles from './LoginPage.module.css';

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const currentUser = useAppSelector(selectCurrentUser);
  const users = useAppSelector((s) => s.auth.users);
  const loading = useAppSelector((s) => s.auth.loading);
  const error = useAppSelector((s) => s.auth.error);

  useEffect(() => {
    dispatch(fetchUsers());
  }, [dispatch]);

  useEffect(() => {
    if (currentUser) navigate('/dashboard', { replace: true });
  }, [currentUser, navigate]);

  const handleSelect = (user: User) => {
    dispatch(loginUser(user));
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>₽</span>
          <div>
            <div className={styles.title}>Казна</div>
            <div className={styles.subtitle}>семейный бюджет</div>
          </div>
        </div>

        <div className={styles.demoNote}>
          <span>🎓</span>
          <div>
            <strong>Учебный демо-режим</strong>
            <p>Выберите профиль для работы. Это демонстрационная авторизация учебного проекта, не предназначенная для хранения реальных финансовых данных.</p>
          </div>
        </div>

        <p className={styles.hint}>Выберите демо-профиль:</p>

        {error && <ErrorBanner message={error} onRetry={() => dispatch(fetchUsers())} />}

        {loading && !error && (
          <div className={styles.loadingWrap}>
            <Spinner size="md" />
          </div>
        )}

        {!loading && !error && (
          <div className={styles.users}>
            {users.map((user) => (
              <button key={user.id} className={styles.userCard} onClick={() => handleSelect(user)}>
                <div className={styles.avatar} style={{ background: user.color }}>
                  {user.initials}
                </div>
                <div className={styles.userInfo}>
                  <div className={styles.userName}>{user.name}</div>
                  <div className={styles.userRole}>
                    {user.role === 'owner' ? 'Владелец' : 'Участник'}
                  </div>
                </div>
                <span className={styles.arrow}>→</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
