import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReferenceData } from '../hooks/useReferenceData'
import { usePostCompetition, usePatchCompetition, useDeleteCompetition } from '../hooks/useMutations'
import { useBankroll } from '../context/BankrollContext'
import type { Competition } from '../api/types'
import Input from '../components/Input'
import Button from '../components/Button'
import styles from './ReferencePage.module.css'

function CompetitionModal({ item, bankrollId, onClose }: { item: Competition | null; bankrollId: string; onClose: () => void }) {
  const [name, setName] = useState(item?.name ?? '')
  const [sport, setSport] = useState(item?.sport ?? '')
  const [country, setCountry] = useState(item?.country ?? '')
  const [error, setError] = useState('')
  const create = usePostCompetition()
  const patch = usePatchCompetition()
  const del = useDeleteCompetition()
  const isPending = create.isPending || patch.isPending || del.isPending

  const handleDelete = async () => {
    setError('')
    try {
      await del.mutateAsync({ id: item!.ID, bankrollId })
      onClose()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  // Save competition — create or patch depending on whether item exists
  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required'); return }
    setError('')
    try {
      if (item) {
        await patch.mutateAsync({ id: item.ID, data: { name: name.trim(), sport: sport.trim(), country: country.trim() }, bankrollId })
      } else {
        await create.mutateAsync({ name: name.trim(), sport: sport.trim(), country: country.trim(), bankrollId })
      }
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
          <div className={styles.modalHeader}>
            <span className={styles.modalTitle}>{item ? 'EDIT COMPETITION' : 'NEW COMPETITION'}</span>
            <button className={styles.closeBtn} onClick={onClose}>✕</button>
          </div>
          <div className={styles.modalBody}>
            <Input label="Name" value={name} onChange={e => setName(e.target.value)} autoFocus placeholder="Premier League" />
            <Input label="Sport" value={sport} onChange={e => setSport(e.target.value)} placeholder="Football" />
            <Input label="Country" value={country} onChange={e => setCountry(e.target.value)} placeholder="England"
              onKeyDown={e => e.key === 'Enter' && handleSave()} />
            {error && <span className={styles.error}>{error}</span>}
          </div>
          <div className={styles.modalActions} style={{ justifyContent: 'space-between' }}>
            <div>
              {item && (
                <Button variant="danger" size="sm" onClick={handleDelete} disabled={isPending}>
                  {del.isPending ? 'DELETING...' : 'DELETE'}
                </Button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button variant="ghost" size="sm" onClick={onClose}>CANCEL</Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={isPending}>
                {isPending ? 'SAVING...' : 'SAVE'}
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

// Competitions reference page — list with click-to-edit
export default function CompetitionsPage() {
  const { activeBankroll } = useBankroll()
  const { competitions, isLoading } = useReferenceData(activeBankroll?.ID)
  const [editing, setEditing] = useState<Competition | null | undefined>(undefined)

  // Column layout: name takes remaining space, fixed widths for sport/country
  const COLS = '1fr 120px 120px'

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>COMPETITIONS</h1>
          <span className={styles.count}>{competitions.length}</span>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditing(null)}>
          + NEW
        </Button>
      </div>

      <div className={styles.tableWrapper}>
        <div className={styles.tableHeader} style={{ gridTemplateColumns: COLS }}>
          <span className={styles.headerCell}>NAME</span>
          <span className={styles.headerCell}>SPORT</span>
          <span className={styles.headerCell}>COUNTRY</span>
        </div>

        {isLoading ? (
          <div className={styles.state}><span className={styles.stateText}>LOADING...</span></div>
        ) : competitions.length === 0 ? (
          <div className={styles.empty}><span className={styles.emptyText}>NO COMPETITIONS YET</span></div>
        ) : (
          competitions.map(c => (
            <div
              key={c.ID}
              className={styles.row}
              style={{ gridTemplateColumns: COLS }}
              onClick={() => setEditing(c)}
            >
              <span className={styles.name}>{c.name}</span>
              <span className={styles.meta}>{c.sport}</span>
              <span className={styles.meta}>{c.country}</span>
            </div>
          ))
        )}
      </div>

      {editing !== undefined && (
        <CompetitionModal item={editing} bankrollId={activeBankroll?.ID ?? ''} onClose={() => setEditing(undefined)} />
      )}
    </div>
  )
}
