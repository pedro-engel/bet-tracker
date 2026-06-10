import styles from './Button.module.css'

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'accent-text'
  size?: 'sm' | 'md'
}

// Brutalist button — Barlow Condensed, uppercase, letter-spaced
export default function Button({
  variant = 'ghost',
  size = 'md',
  className = '',
  children,
  ...rest
}: Props) {
  return (
    <button
      className={[styles.btn, styles[variant], styles[size], className].join(' ')}
      {...rest}
    >
      {children}
    </button>
  )
}
