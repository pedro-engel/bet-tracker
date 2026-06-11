import { useState } from 'react'
import { useBankroll } from '../context/BankrollContext'
import BankrollSettingsModal from './BankrollSettingsModal'
import styles from './BankrollSwitcher.module.css'

// Shows the active bankroll name and buttons to switch or edit it
export default function BankrollSwitcher() {
  const { activeBankroll, setActiveBankroll } = useBankroll()
  const [showSettings, setShowSettings] = useState(false)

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
      <div className={styles.actions}>
        <button className={styles.changeBtn} onClick={() => setActiveBankroll(null)}>
          [CHANGE]
        </button>
        <button className={styles.settingsBtn} onClick={() => setShowSettings(true)}>
          [SETTINGS]
        </button>
      </div>
      {showSettings && <BankrollSettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
