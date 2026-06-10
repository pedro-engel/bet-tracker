import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBankroll } from '../context/BankrollContext'
import { useUser } from '../hooks/useUser'
import styles from './BankrollPicker.module.css'

// Full-screen bankroll selector shown when no active bankroll is set
export default function BankrollPicker() {
  const { setActiveBankroll } = useBankroll()
  const { bankrolls, isLoading } = useUser()
  const navigate = useNavigate()

  // Auto-select if there is only one bankroll
  useEffect(() => {
    if (!isLoading && bankrolls.length === 1) {
      setActiveBankroll(bankrolls[0])
      navigate('/', { replace: true })
    }
  }, [isLoading, bankrolls.length])

  const handleSelect = (bankroll: (typeof bankrolls)[0]) => {
    setActiveBankroll(bankroll)
    navigate('/', { replace: true })
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.brand}>
            <span className={styles.brandAccent}>BET</span>
            <span className={styles.brandText}>TRACKER</span>
          </div>
          <h1 className={styles.title}>SELECT BANKROLL</h1>
          <p className={styles.subtitle}>Choose a bankroll to continue</p>
        </div>

        {isLoading ? (
          <div className={styles.loading}>Loading bankrolls...</div>
        ) : (
          <div className={styles.grid}>
            {bankrolls.map(b => (
              <button
                key={b.ID}
                className={styles.card}
                onClick={() => handleSelect(b)}
              >
                <span className={styles.cardName}>{b.name}</span>
                <span className={styles.cardCurrency}>{b.currency}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
