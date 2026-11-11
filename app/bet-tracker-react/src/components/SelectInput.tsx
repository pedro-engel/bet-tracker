import styles from './SelectInput.module.css'

interface Props extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
}

// Styled select wrapper matching Input component aesthetics
export default function SelectInput({ label, error, className = '', id, children, ...rest }: Props) {
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className={styles.wrapper}>
      {label && (
        <label htmlFor={selectId} className={styles.label}>
          {label}
        </label>
      )}
      <div className={styles.selectWrapper}>
        <select
          id={selectId}
          className={[styles.select, error ? styles.selectError : '', className].join(' ')}
          {...rest}
        >
          {children}
        </select>
        <span className={styles.arrow}>▾</span>
      </div>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  )
}
