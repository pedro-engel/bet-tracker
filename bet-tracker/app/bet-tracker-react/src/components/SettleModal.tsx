import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Bet, BetResult } from '../api/types'
import { useUpdateBetResult } from '../hooks/useMutations'
import Button from './Button'
import SelectInput from './SelectInput'
import StatusPill from './StatusPill'
import styles from './SettleModal.module.css'

const SETTLE_RESULTS: BetResult[] = ['WIN', 'LOSS', 'VOID', 'HALF_WIN', 'HALF_LOSS', 'CANCELLED']

interface Props {
  bet: Bet
  onClose: () => void
}

// Floating modal to settle selection results with Framer Motion entrance animation
export default function SettleModal({ bet, onClose }: Props) {
  const selections = bet.selections ?? []
  const [results, setResults] = useState<Record<string, BetResult>>(
    Object.fromEntries(selections.map(s => [s.ID, s.result === 'PENDING' ? 'WIN' : s.result]))
  )
  const mutation = useUpdateBetResult()

  const setResult = (id: string, result: BetResult) =>
    setResults(prev => ({ ...prev, [id]: result }))

  const handleSubmit = async () => {
    await mutation.mutateAsync({
      betId: bet.ID,
      selections: selections.map(s => ({ id: s.ID, result: results[s.ID] })),
    })
    onClose()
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
          data-testid="settle-modal"
          initial={{ opacity: 0, y: -20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          <div className={styles.header}>
            <span className={styles.title}>SETTLE BET</span>
            <button className={styles.closeBtn} onClick={onClose}>✕</button>
          </div>

          <div className={styles.betMeta}>
            <span className={styles.metaItem}>{bet.betType}</span>
            <span className={styles.metaDot}>·</span>
            <span className={styles.metaItem}>{bet.bookmaker?.name ?? '—'}</span>
            <span className={styles.metaDot}>·</span>
            <span className={styles.metaItem}>
              {Number(bet.stake).toFixed(2)} × {Number(bet.totalOdds).toFixed(2)}
            </span>
            <StatusPill result={bet.result} />
          </div>

          <div className={styles.selections}>
            {selections.map(sel => (
              <div key={sel.ID} className={styles.selRow}>
                <span className={styles.selPick}>{sel.pick}</span>
                <span className={styles.selMarket}>{sel.marketType?.name ?? '—'}</span>
                <SelectInput
                  value={results[sel.ID]}
                  onChange={e => setResult(sel.ID, e.target.value as BetResult)}
                >
                  {SETTLE_RESULTS.map(r => (
                    <option key={r} value={r}>{r.replace('_', ' ')}</option>
                  ))}
                </SelectInput>
              </div>
            ))}
          </div>

          <div className={styles.actions}>
            <Button variant="ghost" size="sm" onClick={onClose}>
              CANCEL
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSubmit}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'SAVING...' : 'SAVE RESULTS'}
            </Button>
          </div>

          {mutation.isError && (
            <div className={styles.errorMsg}>
              {(mutation.error as Error)?.message ?? 'Error saving results'}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
