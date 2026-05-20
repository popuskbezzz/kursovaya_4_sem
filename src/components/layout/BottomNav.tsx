import { NavLink } from 'react-router-dom';
import styles from './BottomNav.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', icon: '🏠', label: 'Обзор' },
  { to: '/transactions', icon: '💳', label: 'Операции' },
  { to: '/analytics', icon: '📊', label: 'Аналитика' },
  { to: '/goals', icon: '🎯', label: 'Цели' },
  { to: '/settings', icon: '⚙️', label: 'Настройки' },
];

export function BottomNav() {
  return (
    <nav className={styles.nav} aria-label="Нижняя навигация">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            [styles.item, isActive ? styles.itemActive : ''].filter(Boolean).join(' ')
          }
        >
          <span className={styles.icon}>{item.icon}</span>
          <span className={styles.label}>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
