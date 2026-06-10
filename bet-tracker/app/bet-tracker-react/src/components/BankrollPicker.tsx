import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBankroll } from '../context/BankrollContext'
import { usePostBankroll } from '../hooks/useMutations'
import styles from './BankrollPicker.module.css'

const CURRENCIES = ['BRL', 'USD', 'EUR', 'GBP', 'ARS']

// Full-screen bankroll selector shown when no active bankroll is set
export default function BankrollPicker() {
  // Read userId and bankrolls from context — same query instance, already loaded
  const { setActiveBankroll, userId, bankrolls } = useBankroll()
  const isLoading = userId === null && bankrolls.length === 0
  const navigate = useNavigate()
  const postBankroll = usePostBankroll()

  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCurrency, setNewCurrency] = useState('BRL')
  const [initialCapital, setInitialCapital] = useState(0)
  const [createError, setCreateError] = useState('')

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

  const handleCreate = async () => {
    if (!newName.trim()) { setCreateError('Name is required'); return }
    if (!userId) { setCreateError('User not loaded'); return }
    setCreateError('')
    try {
      const created = await postBankroll.mutateAsync({
        name: newName.trim(),
        currency: newCurrency,
        user_ID: userId,
        initialCapital,
      })
      setActiveBankroll(created)
      navigate('/', { replace: true })
    } catch (e) {
      setCreateError((e as Error).message)
    }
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
          <>
            {bankrolls.length > 0 && (
              <div className={styles.grid}>
                {bankrolls.map(b => (
                  <button
                    key={b.ID}
                    className={styles.card}
                    onClick={() => handleSelect(b)}
                  >
                    <span className={styles.cardName}>{b.name}</span>
                    <div className={styles.cardMeta}>
                      <span className={styles.cardCurrency}>{b.currency}</span>
                      {b.currentCapital !== undefined && (
                        <span className={styles.cardCapital}>
                          {Number(b.currentCapital).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className={styles.createSection}>
              {!showCreate ? (
                <button
                  className={styles.createTrigger}
                  onClick={() => setShowCreate(true)}
                >
                  + NEW BANKROLL
                </button>
              ) : (
                <div className={styles.createForm}>
                  <div className={styles.createTitle}>NEW BANKROLL</div>
                  <div className={styles.createFields}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel}>NAME</label>
                      <input
                        className={styles.input}
                        type="text"
                        placeholder="e.g. Main Bankroll"
                        value={newName}
                        onChange={e => setNewName(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleCreate()}
                        autoFocus
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel}>CURRENCY</label>
                      <select
                        className={styles.select}
                        value={newCurrency}
                        onChange={e => setNewCurrency(e.target.value)}
                      >
                        {CURRENCIES.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>INITIAL CAPITAL</label>
                    <input
                      className={styles.input}
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={initialCapital || ''}
                      onChange={e => setInitialCapital(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  {createError && (
                    <span className={styles.error}>{createError}</span>
                  )}
                  <div className={styles.createActions}>
                    <button
                      className={styles.cancelBtn}
                      onClick={() => { setShowCreate(false); setNewName(''); setInitialCapital(0); setCreateError('') }}
                    >
                      CANCEL
                    </button>
                    <button
                      className={styles.submitBtn}
                      onClick={handleCreate}
                      disabled={postBankroll.isPending || !newName.trim()}
                    >
                      {postBankroll.isPending ? 'CREATING...' : 'CREATE & SELECT'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
