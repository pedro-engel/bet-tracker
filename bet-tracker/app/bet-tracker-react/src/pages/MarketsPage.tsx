import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReferenceData } from '../hooks/useReferenceData'
import { usePostMarket, usePatchMarket, useDeleteMarket } from '../hooks/useMutations'
import { useBankroll } from '../context/BankrollContext'
import type { Market } from '../api/types'
import Input from '../components/Input'
import Button from '../components/Button'
import styles from './ReferencePage.module.css'

// Modal for creating or editing a market
function MarketModal({ item, bankrollId, onClose }: { item: Market | null; bankrollId: string; onClose: () => void }) {
  const [name, setName] = useState(item?.name ?? '')
  const [error, setError] = useState('')
  const create = usePostMarket()
  const patch = usePatchMarket()
  const del = useDeleteMarket()
  const isPending = create.isPending || patch.isPending || del.isPending

  // Delete an existing market and close the modal
  const handleDelete = async () => {
    setError('')
    try {
      await del.mutateAsync({ id: item!.ID, bankrollId })
      onClose()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  // Validate, then create or patch depending on whether we have an existing item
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
      <motion.div className={styles.backdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={e => { if (e.target === e.currentTarget) onClose() }}>
        <motion.div className={styles.modal}
          initial={{ opacity: 0, y: -16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}>
          <div className={styles.modalHeader}>
            <span className={styles.modalTitle}>{item ? 'EDIT MARKET' : 'NEW MARKET'}</span>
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

// Reference page listing all markets with click-to-edit and new market creation
export default function MarketsPage() {
  const { activeBankroll } = useBankroll()
  const { markets, isLoading } = useReferenceData(activeBankroll?.ID)
  const [editing, setEditing] = useState<Market | null | undefined>(undefined)

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>MARKETS</h1>
          <span className={styles.count}>{markets.length}</span>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditing(null)}>+ NEW</Button>
      </div>
      <div className={styles.tableWrapper}>
        <div className={styles.tableHeader} style={{ gridTemplateColumns: '1fr' }}>
          <span className={styles.headerCell}>NAME</span>
        </div>
        {isLoading ? (
          <div className={styles.state}><span className={styles.stateText}>LOADING...</span></div>
        ) : markets.length === 0 ? (
          <div className={styles.empty}><span className={styles.emptyText}>NO MARKETS YET</span></div>
        ) : (
          markets.map(m => (
            <div key={m.ID} className={styles.row} style={{ gridTemplateColumns: '1fr' }} onClick={() => setEditing(m)}>
              <span className={styles.name}>{m.name}</span>
            </div>
          ))
        )}
      </div>
      {editing !== undefined && <MarketModal item={editing} bankrollId={activeBankroll?.ID ?? ''} onClose={() => setEditing(undefined)} />}
    </div>
  )
}
