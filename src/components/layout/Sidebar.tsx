import { NavLink } from 'react-router-dom';
import { useAppSelector } from '@/app/store/hooks';
import { selectCurrentUser, selectBudgetMode } from '@/app/store/selectors';
import styles from './Sidebar.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', icon: '🏠', label: 'Обзор' },
  { to: '/transactions', icon: '💳', label: 'Транзакции' },
  { to: '/categories', icon: '🗂️', label: 'Категории' },
  { to: '/analytics', icon: '📊', label: 'Аналитика' },
  { to: '/goals', icon: '🎯', label: 'Цели' },
  { to: '/settings', icon: '⚙️', label: 'Настройки' },
];

export function Sidebar() {
  const user = useAppSelector(selectCurrentUser);
  const mode = useAppSelector(selectBudgetMode);

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>₽</span>
        <div>
          <div className={styles.logoTitle}>Казна</div>
          <div className={styles.logoSub}>семейный бюджет</div>
        </div>
      </div>

      <nav className={styles.nav}>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              [styles.navItem, isActive ? styles.navItemActive : ''].filter(Boolean).join(' ')
            }
          >
            <span className={styles.navIcon}>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {user && (
        <div className={styles.userInfo}>
          <div className={styles.avatar} style={{ background: user.color }}>
            {user.initials}
          </div>
          <div className={styles.userDetails}>
            <div className={styles.userName}>{user.name.split(' ')[0]}</div>
            <div className={styles.userMode}>
              {mode === 'personal' ? 'Личный бюджет' : 'Семейный бюджет'}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
