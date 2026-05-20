import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { removeToast } from '@/app/store/slices/uiSlice';
import { selectToasts } from '@/app/store/selectors';
import styles from './Toast.module.css';

export function ToastContainer() {
  const toasts = useAppSelector(selectToasts);

  return (
    <div className={styles.container} aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} id={toast.id} type={toast.type} message={toast.message} />
      ))}
    </div>
  );
}

interface ToastItemProps {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

function ToastItem({ id, type, message }: ToastItemProps) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const timer = setTimeout(() => dispatch(removeToast(id)), 3500);
    return () => clearTimeout(timer);
  }, [id, dispatch]);

  const icons = { success: '✓', error: '✕', info: 'ℹ' };

  return (
    <div className={[styles.toast, styles[type]].join(' ')} role="status">
      <span className={styles.icon}>{icons[type]}</span>
      <span className={styles.message}>{message}</span>
      <button className={styles.dismiss} onClick={() => dispatch(removeToast(id))} aria-label="Закрыть">
        ✕
      </button>
    </div>
  );
}
