import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { selectCurrentUser, selectBudgetMode } from '@/app/store/selectors';
import { setBudgetMode } from '@/app/store/slices/authSlice';
import type { BudgetScope } from '@/types';
import styles from './Header.module.css';

export function Header() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const mode = useAppSelector(selectBudgetMode);

  const toggleMode = (m: BudgetScope) => dispatch(setBudgetMode(m));

  return (
    <header className={styles.header}>
      <div className={styles.mobileTitle} aria-hidden="true">Казна</div>

      <div className={styles.modeSwitcher}>
        <button
          className={[styles.modeBtn, mode === 'personal' ? styles.modeBtnActive : ''].join(' ')}
          onClick={() => toggleMode('personal')}
          aria-pressed={mode === 'personal'}
        >
          Личный
        </button>
        <button
          className={[styles.modeBtn, mode === 'family' ? styles.modeBtnActive : ''].join(' ')}
          onClick={() => toggleMode('family')}
          aria-pressed={mode === 'family'}
        >
          Семейный
        </button>
      </div>

      {user && (
        <div className={styles.userChip}>
          <div className={styles.avatar} style={{ background: user.color }}>
            {user.initials}
          </div>
          <span className={styles.userName}>{user.name.split(' ')[0]}</span>
        </div>
      )}
    </header>
  );
}
