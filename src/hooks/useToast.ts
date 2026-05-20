import { useCallback } from 'react';
import { useAppDispatch } from '@/app/store/hooks';
import { addToast, removeToast } from '@/app/store/slices/uiSlice';

export function useToast() {
  const dispatch = useAppDispatch();

  const showToast = useCallback(
    (type: 'success' | 'error' | 'info', message: string, duration = 3500) => {
      const id = crypto.randomUUID();
      dispatch(addToast({ type, message }));
      setTimeout(() => dispatch(removeToast(id)), duration);
    },
    [dispatch]
  );

  const success = useCallback(
    (message: string) => showToast('success', message),
    [showToast]
  );
  const error = useCallback(
    (message: string) => showToast('error', message),
    [showToast]
  );
  const info = useCallback(
    (message: string) => showToast('info', message),
    [showToast]
  );

  return { success, error, info };
}
