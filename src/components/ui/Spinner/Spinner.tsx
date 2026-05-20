import styles from './Spinner.module.css';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  fullPage?: boolean;
}

export function Spinner({ size = 'md', fullPage = false }: SpinnerProps) {
  const spinner = (
    <div
      className={[styles.spinner, styles[size]].join(' ')}
      role="status"
      aria-label="Загрузка..."
    />
  );
  if (fullPage) {
    return <div className={styles.fullPage}>{spinner}</div>;
  }
  return spinner;
}
