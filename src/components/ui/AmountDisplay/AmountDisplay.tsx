import styles from './AmountDisplay.module.css';
import { formatAmount } from '@/utils/calculations';

interface AmountDisplayProps {
  amount: number;
  type?: 'income' | 'expense' | 'neutral';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSign?: boolean;
}

export function AmountDisplay({ amount, type = 'neutral', size = 'md', showSign = false }: AmountDisplayProps) {
  const sign = showSign ? (type === 'income' ? '+' : type === 'expense' ? '−' : '') : '';
  return (
    <span className={[styles.amount, styles[type], styles[size]].join(' ')}>
      {sign}{formatAmount(amount)}
    </span>
  );
}
