import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReferenceData } from '../hooks/useReferenceData'
import { usePostTipster, usePatchTipster, useDeleteTipster } from '../hooks/useMutations'
import { useBankroll } from '../context/BankrollContext'
import type { Tipster } from '../api/types'
import Input from '../components/Input'
import Button from '../components/Button'
import styles from './ReferencePage.module.css'

// Modal for creating or editing a tipster by name
function TipsterModal({ item, bankrollId, onClose }: { item: Tipster | null; bankrollId: string; onClose: () => void }) {
  const [name, setName] = useState(item?.name ?? '')
  const [error, setError] = useState('')
  const create = usePostTipster()
  const patch = usePatchTipster()
  const del = useDeleteTipster()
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

  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required'); return }
    setError('')
    try {
      if (item) {
        await patch.mutateAsync({ id: item.ID, name: name.trim(), bankrollId })
      } else {
        await create.mutateAsync({ name: name.trim(), bankrollId })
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
            <span className={styles.modalTitle}>{item ? 'EDIT TIPSTER' : 'NEW TIPSTER'}</span>
            <button className={styles.closeBtn} onClick={onClose}>✕</button>
          </div>
          <div className={styles.modalBody}>
            <Input label="Name" value={name} onChange={e => setName(e.target.value)} autoFocus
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

// Tipsters reference page — list with click-to-edit
export default function TipstersPage() {
  const { activeBankroll } = useBankroll()
  const { tipsters, isLoading } = useReferenceData(activeBankroll?.ID)
  const [editing, setEditing] = useState<Tipster | null | undefined>(undefined)
  // undefined = modal closed, null = create mode, Tipster = edit mode

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>TIPSTERS</h1>
          <span className={styles.count}>{tipsters.length}</span>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditing(null)}>
          + NEW
        </Button>
      </div>

      <div className={styles.tableWrapper}>
        <div className={styles.tableHeader} style={{ gridTemplateColumns: '1fr' }}>
          <span className={styles.headerCell}>NAME</span>
        </div>

        {isLoading ? (
          <div className={styles.state}><span className={styles.stateText}>LOADING...</span></div>
        ) : tipsters.length === 0 ? (
          <div className={styles.empty}><span className={styles.emptyText}>NO TIPSTERS YET</span></div>
        ) : (
          tipsters.map(t => (
            <div
              key={t.ID}
              className={styles.row}
              style={{ gridTemplateColumns: '1fr' }}
              onClick={() => setEditing(t)}
            >
              <span className={styles.name}>{t.name}</span>
            </div>
          ))
        )}
      </div>

      {editing !== undefined && (
        <TipsterModal item={editing} bankrollId={activeBankroll?.ID ?? ''} onClose={() => setEditing(undefined)} />
      )}
    </div>
  )
}
