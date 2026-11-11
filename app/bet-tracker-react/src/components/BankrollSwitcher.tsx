import { useBankroll } from '../context/BankrollContext'
import styles from './BankrollSwitcher.module.css'

// Shows the active bankroll name and a button to switch to a different one
export default function BankrollSwitcher() {
  const { activeBankroll, setActiveBankroll } = useBankroll()

  if (!activeBankroll) return null

  return (
    <div className={styles.wrapper}>
      <div className={styles.info}>
        <span className={styles.label}>BANKROLL</span>
        <span className={styles.name}>{activeBankroll.name}</span>
        <div className={styles.capitalRow}>
          <span className={styles.currency}>{activeBankroll.currency}</span>
          {activeBankroll.currentCapital !== undefined && (
            <span className={styles.capital}>
              {Number(activeBankroll.currentCapital).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          )}
        </div>
      </div>
      <button
        className={styles.changeBtn}
        onClick={() => setActiveBankroll(null)}
        title="Switch bankroll"
      >
        [CHANGE]
      </button>
    </div>
  )
}
