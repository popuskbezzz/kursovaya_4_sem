import { forwardRef } from 'react';
import styles from './Textarea.module.css';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, id, className = '', ...props }, ref) => {
    const inputId = id ?? `textarea-${label?.replace(/\s+/g, '-').toLowerCase()}`;
    return (
      <div className={styles.wrapper}>
        {label && (
          <label className={styles.label} htmlFor={inputId}>
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={[styles.textarea, error ? styles.textareaError : '', className].filter(Boolean).join(' ')}
          rows={3}
          {...props}
        />
        {error && <span className={styles.error} role="alert">{error}</span>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
