import { useState } from 'react'
import styles from './InlineCreateForm.module.css'

interface Props {
  trigger: string
  title: string
  children: (close: () => void) => React.ReactNode
}

// Expandable inline form panel for creating entities on-the-fly
export default function InlineCreateForm({ trigger, title, children }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <div className={styles.wrapper}>
      {!open && (
        <button
          type="button"
          className={styles.trigger}
          onClick={() => setOpen(true)}
        >
          {trigger}
        </button>
      )}
      {open && (
        <div className={styles.panel}>
          <div className={styles.header}>
            <span className={styles.title}>{title}</span>
            <button
              type="button"
              className={styles.close}
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>
          <div className={styles.body}>{children(() => setOpen(false))}</div>
        </div>
      )}
    </div>
  )
}
