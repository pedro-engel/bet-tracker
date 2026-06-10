import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReferenceData } from '../hooks/useReferenceData'
import { usePostBookmaker, usePatchBookmaker } from '../hooks/useMutations'
import type { Bookmaker } from '../api/types'
import Input from '../components/Input'
import Button from '../components/Button'
import styles from './ReferencePage.module.css'

// Modal for creating or editing a bookmaker by name
function BookmakerModal({
  item,
  onClose,
}: {
  item: Bookmaker | null  // null = create mode
  onClose: () => void
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [error, setError] = useState('')
  const create = usePostBookmaker()
  const patch = usePatchBookmaker()
  const isPending = create.isPending || patch.isPending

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
            <span className={styles.modalTitle}>{item ? 'EDIT BOOKMAKER' : 'NEW BOOKMAKER'}</span>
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

// Bookmakers reference page — list with click-to-edit
export default function BookmakersPage() {
  const { bookmakers, isLoading } = useReferenceData()
  const [editing, setEditing] = useState<Bookmaker | null | undefined>(undefined)
  // undefined = modal closed, null = create mode, Bookmaker = edit mode

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>BOOKMAKERS</h1>
          <span className={styles.count}>{bookmakers.length}</span>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditing(null)}>
          + NEW
        </Button>
      </div>

      <div className={styles.tableWrapper}>
        <div className={styles.tableHeader} style={{ gridTemplateColumns: '1fr 120px' }}>
          <span className={styles.headerCell}>NAME</span>
          <span className={styles.headerCell}>ID</span>
        </div>

        {isLoading ? (
          <div className={styles.state}><span className={styles.stateText}>LOADING...</span></div>
        ) : bookmakers.length === 0 ? (
          <div className={styles.empty}><span className={styles.emptyText}>NO BOOKMAKERS YET</span></div>
        ) : (
          bookmakers.map(b => (
            <div
              key={b.ID}
              className={styles.row}
              style={{ gridTemplateColumns: '1fr 120px' }}
              onClick={() => setEditing(b)}
            >
              <span className={styles.name}>{b.name}</span>
              <span className={styles.id}>{b.ID.slice(0, 8)}…</span>
            </div>
          ))
        )}
      </div>

      {editing !== undefined && (
        <BookmakerModal item={editing} onClose={() => setEditing(undefined)} />
      )}
    </div>
  )
}
