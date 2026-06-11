import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReferenceData } from '../hooks/useReferenceData'
import { usePostSport, usePatchSport } from '../hooks/useMutations'
import type { Sport } from '../api/types'
import Input from '../components/Input'
import Button from '../components/Button'
import styles from './ReferencePage.module.css'

// Modal for creating or editing a sport
function SportModal({ item, onClose }: { item: Sport | null; onClose: () => void }) {
  const [name, setName] = useState(item?.name ?? '')
  const [error, setError] = useState('')
  const create = usePostSport()
  const patch = usePatchSport()
  const isPending = create.isPending || patch.isPending

  // Validate, then create or patch depending on whether we have an existing item
  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required'); return }
    setError('')
    try {
      if (item) {
        await patch.mutateAsync({ id: item.ID, name: name.trim() })
      } else {
        await create.mutateAsync(name.trim())
      }
      onClose()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <AnimatePresence>
      <motion.div className={styles.backdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={e => { if (e.target === e.currentTarget) onClose() }}>
        <motion.div className={styles.modal}
          initial={{ opacity: 0, y: -16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}>
          <div className={styles.modalHeader}>
            <span className={styles.modalTitle}>{item ? 'EDIT SPORT' : 'NEW SPORT'}</span>
            <button className={styles.closeBtn} onClick={onClose}>✕</button>
          </div>
          <div className={styles.modalBody}>
            <Input label="Name" value={name} onChange={e => setName(e.target.value)} autoFocus
              onKeyDown={e => e.key === 'Enter' && handleSave()} />
            {error && <span className={styles.error}>{error}</span>}
          </div>
          <div className={styles.modalActions}>
            <Button variant="ghost" size="sm" onClick={onClose}>CANCEL</Button>
            <Button variant="primary" size="sm" onClick={handleSave} disabled={isPending}>
              {isPending ? 'SAVING...' : 'SAVE'}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

// Reference page listing all sports with click-to-edit and new sport creation
export default function SportsPage() {
  const { sports, isLoading } = useReferenceData()
  const [editing, setEditing] = useState<Sport | null | undefined>(undefined)

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>SPORTS</h1>
          <span className={styles.count}>{sports.length}</span>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditing(null)}>+ NEW</Button>
      </div>
      <div className={styles.tableWrapper}>
        <div className={styles.tableHeader} style={{ gridTemplateColumns: '1fr 120px' }}>
          <span className={styles.headerCell}>NAME</span>
          <span className={styles.headerCell}>ID</span>
        </div>
        {isLoading ? (
          <div className={styles.state}><span className={styles.stateText}>LOADING...</span></div>
        ) : sports.length === 0 ? (
          <div className={styles.empty}><span className={styles.emptyText}>NO SPORTS YET</span></div>
        ) : (
          sports.map(s => (
            <div key={s.ID} className={styles.row} style={{ gridTemplateColumns: '1fr 120px' }} onClick={() => setEditing(s)}>
              <span className={styles.name}>{s.name}</span>
              <span className={styles.id}>{s.ID.slice(0, 8)}…</span>
            </div>
          ))
        )}
      </div>
      {editing !== undefined && <SportModal item={editing} onClose={() => setEditing(undefined)} />}
    </div>
  )
}
