import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { selectCurrentUser, selectTheme, selectBudgetMode } from '@/app/store/selectors';
import { logoutUser, setBudgetMode } from '@/app/store/slices/authSlice';
import { setTheme, addToast } from '@/app/store/slices/uiSlice';
import { clearAllStoredData } from '@/utils/localStorage';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { ConfirmDialog } from '@/components/ui/Modal';
import { LS_KEYS } from '@/types';
import styles from './SettingsPage.module.css';

export function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(selectCurrentUser);
  const theme = useAppSelector(selectTheme);
  const budgetMode = useAppSelector(selectBudgetMode);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate('/login', { replace: true });
  };

  const handleThemeToggle = () => {
    dispatch(setTheme(theme === 'light' ? 'dark' : 'light'));
  };

  const handleResetDemo = () => {
    clearAllStoredData();
    dispatch(addToast({ type: 'info', message: 'Настройки сброшены. Перезагрузите страницу.' }));
    setShowResetConfirm(false);
  };

  return (
    <div>
      <PageHeader title="Настройки" />

      <div className={styles.sections}>
        {/* Текущий профиль */}
        {user && (
          <Card>
            <h3 className={styles.sectionTitle}>Текущий профиль</h3>
            <div className={styles.profileRow}>
              <div className={styles.avatar} style={{ background: user.color }}>
                {user.initials}
              </div>
              <div>
                <div className={styles.profileName}>{user.name}</div>
                <div className={styles.profileRole}>{user.role === 'owner' ? 'Владелец' : 'Участник'}</div>
              </div>
            </div>
            <Button variant="secondary" onClick={handleLogout} className={styles.logoutBtn}>
              Сменить профиль
            </Button>
          </Card>
        )}

        {/* Режим бюджета */}
        <Card>
          <h3 className={styles.sectionTitle}>Режим бюджета</h3>
          <div className={styles.modeRow}>
            <div className={styles.modeOption}>
              <strong>👤 Личный</strong>
              <p>Только ваши транзакции</p>
            </div>
            <Button
              variant={budgetMode === 'personal' ? 'primary' : 'secondary'}
              onClick={() => dispatch(setBudgetMode('personal'))}
            >
              {budgetMode === 'personal' ? '✓ Активен' : 'Выбрать'}
            </Button>
          </div>
          <div className={styles.modeRow}>
            <div className={styles.modeOption}>
              <strong>👨‍👩‍👧 Семейный</strong>
              <p>Общие транзакции семьи</p>
            </div>
            <Button
              variant={budgetMode === 'family' ? 'primary' : 'secondary'}
              onClick={() => dispatch(setBudgetMode('family'))}
            >
              {budgetMode === 'family' ? '✓ Активен' : 'Выбрать'}
            </Button>
          </div>
        </Card>

        {/* Внешний вид */}
        <Card>
          <h3 className={styles.sectionTitle}>Внешний вид</h3>
          <div className={styles.settingRow}>
            <div>
              <strong>Тема</strong>
              <p className={styles.settingDesc}>{theme === 'light' ? 'Светлая' : 'Тёмная'}</p>
            </div>
            <Button variant="secondary" onClick={handleThemeToggle}>
              {theme === 'light' ? '🌙 Тёмная' : '☀ Светлая'}
            </Button>
          </div>
        </Card>

        {/* Что хранится в localStorage */}
        <Card>
          <h3 className={styles.sectionTitle}>Данные в браузере (localStorage)</h3>
          <p className={styles.lsDesc}>Следующие данные хранятся локально в вашем браузере:</p>
          <ul className={styles.lsList}>
            {Object.entries(LS_KEYS).map(([key, value]) => (
              <li key={key} className={styles.lsItem}>
                <code className={styles.lsKey}>{value}</code>
                <span className={styles.lsKeyLabel}>{
                  key === 'USER_ID' ? 'ID текущего пользователя' :
                  key === 'BUDGET_MODE' ? 'Режим бюджета (personal/family)' :
                  key === 'THEME' ? 'Выбранная тема' :
                  'Последние фильтры'
                }</span>
              </li>
            ))}
          </ul>
        </Card>

        {/* О демо-режиме */}
        <Card>
          <h3 className={styles.sectionTitle}>О проекте</h3>
          <div className={styles.demoNote}>
            <p><strong>⚠ Учебный демо-проект</strong></p>
            <p>«Казна: семейный бюджет» — курсовая работа по дисциплине «Фронтенд-разработка», РТУ МИРЭА, 2026 г.</p>
            <p>Аутентификация демонстрационная и не обеспечивает реальную безопасность. Данные хранятся в json-server (локально). Не используйте для хранения реальных финансовых данных.</p>
            <p><strong>Стек:</strong> React + TypeScript + Redux Toolkit + React Hook Form + Zod + json-server + Chart.js</p>
          </div>
          <Button variant="danger" onClick={() => setShowResetConfirm(true)} className={styles.resetBtn}>
            Сбросить настройки демо
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={handleResetDemo}
        title="Сбросить настройки?"
        message="Все пользовательские настройки (тема, режим бюджета, фильтры) будут очищены из localStorage. Данные транзакций не удаляются."
        confirmLabel="Сбросить"
      />
    </div>
  );
}
