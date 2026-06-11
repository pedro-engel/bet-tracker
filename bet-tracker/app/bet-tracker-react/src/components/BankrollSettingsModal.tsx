import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useBankroll } from '../context/BankrollContext'
import { usePatchBankroll } from '../hooks/useMutations'
import { useQueryClient } from '@tanstack/react-query'
import styles from './BankrollSettingsModal.module.css'

const CURRENCIES = ['BRL', 'USD', 'EUR', 'GBP', 'ARS']

interface Props {
  onClose: () => void
}

// Modal for editing bankroll name, currency, and initial capital
export default function BankrollSettingsModal({ onClose }: Props) {
  const { activeBankroll, setActiveBankroll } = useBankroll()
  const patchBankroll = usePatchBankroll()
  const qc = useQueryClient()

  const [name, setName] = useState(activeBankroll?.name ?? '')
  const [currency, setCurrency] = useState(activeBankroll?.currency ?? 'BRL')
  const [initialCapital, setInitialCapital] = useState(activeBankroll?.initialCapital ?? 0)
  const [error, setError] = useState('')

  if (!activeBankroll) return null

  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required'); return }
    setError('')
    try {
      await patchBankroll.mutateAsync({
        id: activeBankroll.ID,
        data: { name: name.trim(), currency, initialCapital },
      })
      // Refresh bankrolls cache and update active bankroll in context
      await qc.invalidateQueries({ queryKey: ['bankrolls'] })
      const updated = { ...activeBankroll, name: name.trim(), currency, initialCapital }
      setActiveBankroll(updated)
      onClose()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        className={styles.backdrop}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={e => { if (e.target === e.currentTarget) onClose() }}
      >
        <motion.div
          className={styles.modal}
          initial={{ opacity: 0, y: -16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
        >
          <div className={styles.header}>
            <span className={styles.title}>BANKROLL SETTINGS</span>
            <button className={styles.closeBtn} onClick={onClose}>✕</button>
          </div>

          <div className={styles.body}>
            <div className={styles.field}>
              <label className={styles.label}>NAME</label>
              <input
                className={styles.input}
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>CURRENCY</label>
              <select
                className={styles.select}
                value={currency}
                onChange={e => setCurrency(e.target.value)}
              >
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>INITIAL CAPITAL</label>
              <input
                className={styles.input}
                type="number"
                min="0"
                step="0.01"
                value={initialCapital}
                onChange={e => setInitialCapital(parseFloat(e.target.value) || 0)}
              />
            </div>

            {error && <span className={styles.error}>{error}</span>}
          </div>

          <div className={styles.actions}>
            <button className={styles.cancelBtn} onClick={onClose}>CANCEL</button>
            <button
              className={styles.saveBtn}
              onClick={handleSave}
              disabled={patchBankroll.isPending}
            >
              {patchBankroll.isPending ? 'SAVING...' : 'SAVE'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
