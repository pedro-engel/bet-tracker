import type { RecencyFilter, VenueFilter } from '../api/types'
import styles from './PeriodFilter.module.css'

interface PeriodFilterProps {
  recency: RecencyFilter
  venue: VenueFilter
  onRecencyChange(r: RecencyFilter): void
  onVenueChange(v: VenueFilter): void
}

// Dual segmented control: recency window (all/last10/last5) and venue (all/home/away)
export default function PeriodFilter({ recency, venue, onRecencyChange, onVenueChange }: PeriodFilterProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.group}>
        <button
          className={recency === 'all' ? styles.btnActive : styles.btn}
          onClick={() => onRecencyChange('all')}
        >
          Todos
        </button>
        <button
          className={recency === 'last10' ? styles.btnActive : styles.btn}
          onClick={() => onRecencyChange('last10')}
        >
          Últ. 10
        </button>
        <button
          className={recency === 'last5' ? styles.btnActive : styles.btn}
          onClick={() => onRecencyChange('last5')}
        >
          Últ. 5
        </button>
      </div>
      <div className={styles.group}>
        <button
          className={venue === 'all' ? styles.btnActive : styles.btn}
          onClick={() => onVenueChange('all')}
        >
          Todos
        </button>
        <button
          className={venue === 'home' ? styles.btnActive : styles.btn}
          onClick={() => onVenueChange('home')}
        >
          Casa
        </button>
        <button
          className={venue === 'away' ? styles.btnActive : styles.btn}
          onClick={() => onVenueChange('away')}
        >
          Fora
        </button>
      </div>
    </div>
  )
}
