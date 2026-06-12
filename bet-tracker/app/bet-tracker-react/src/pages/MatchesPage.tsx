import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useReferenceData } from '../hooks/useReferenceData'
import { usePostMatch, useDeleteMatch } from '../hooks/useMutations'
import { useBankroll } from '../context/BankrollContext'
import type { Match } from '../api/types'
import Input from '../components/Input'
import Button from '../components/Button'
import styles from './ReferencePage.module.css'

// Shared select style that matches the Input component's visual design
const selectStyle: React.CSSProperties = {
  background: 'var(--bg-raised)',
  border: '1px solid var(--border)',
  borderRadius: 3,
  padding: '8px 10px',
  color: 'var(--text-primary)',
  fontFamily: 'var(--font-mono)',
  fontSize: '0.85rem',
  width: '100%',
  transition: 'border-color 0.15s',
}

// Shared label style matching the Input component's label
const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  fontFamily: 'var(--font-ui)',
  fontSize: '0.7rem',
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--text-secondary)',
}

function MatchModal({ item, bankrollId, onClose }: { item: Match | null; bankrollId: string; onClose: () => void }) {
  const { teams, competitions } = useReferenceData(bankrollId)

  // Form state — pre-fill from item when editing
  const [homeTeam_ID, setHomeTeamId] = useState(item?.homeTeam_ID ?? item?.homeTeam?.ID ?? '')
  const [awayTeam_ID, setAwayTeamId] = useState(item?.awayTeam_ID ?? item?.awayTeam?.ID ?? '')
  const [competition_ID, setCompetitionId] = useState(item?.competition_ID ?? item?.competition?.ID ?? '')
  const [startTime, setStartTime] = useState(() => {
    // Convert ISO string to datetime-local format (strip seconds/ms)
    if (!item?.startTime) return ''
    return item.startTime.slice(0, 16)
  })
  const [error, setError] = useState('')

  const create = usePostMatch()
  const del = useDeleteMatch()
  const isPending = create.isPending || del.isPending

  // Create a new match from the form values
  const handleSave = async () => {
    if (!homeTeam_ID) { setError('Home team is required'); return }
    if (!awayTeam_ID) { setError('Away team is required'); return }
    if (homeTeam_ID === awayTeam_ID) { setError('Home and away teams must be different'); return }
    if (!competition_ID) { setError('Competition is required'); return }
    if (!startTime) { setError('Start time is required'); return }
    setError('')
    try {
      await create.mutateAsync({ homeTeam_ID, awayTeam_ID, competition_ID, startTime, bankrollId })
      onClose()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  // Delete the match — only available in edit mode
  const handleDelete = async () => {
    setError('')
    try {
      await del.mutateAsync({ id: item!.ID, bankrollId })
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
            <span className={styles.modalTitle}>{item ? 'MATCH DETAILS' : 'NEW MATCH'}</span>
            <button className={styles.closeBtn} onClick={onClose}>✕</button>
          </div>

          <div className={styles.modalBody}>
            {/* Home team dropdown */}
            <label style={labelStyle}>
              HOME TEAM
              <select
                value={homeTeam_ID}
                onChange={e => setHomeTeamId(e.target.value)}
                style={selectStyle}
                disabled={!!item}
              >
                <option value="">— select —</option>
                {teams.map(t => (
                  <option key={t.ID} value={t.ID}>{t.name}</option>
                ))}
              </select>
            </label>

            {/* Away team dropdown */}
            <label style={labelStyle}>
              AWAY TEAM
              <select
                value={awayTeam_ID}
                onChange={e => setAwayTeamId(e.target.value)}
                style={selectStyle}
                disabled={!!item}
              >
                <option value="">— select —</option>
                {teams.map(t => (
                  <option key={t.ID} value={t.ID}>{t.name}</option>
                ))}
              </select>
            </label>

            {/* Competition dropdown */}
            <label style={labelStyle}>
              COMPETITION
              <select
                value={competition_ID}
                onChange={e => setCompetitionId(e.target.value)}
                style={selectStyle}
                disabled={!!item}
              >
                <option value="">— select —</option>
                {competitions.map(c => (
                  <option key={c.ID} value={c.ID}>{c.name}</option>
                ))}
              </select>
            </label>

            {/* Start time — datetime-local picker */}
            <Input
              label="Start Time"
              type="datetime-local"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              disabled={!!item}
            />

            {error && <span className={styles.error}>{error}</span>}
          </div>

          <div className={styles.modalActions} style={item ? { justifyContent: 'space-between' } : undefined}>
            {/* Delete button — only shown in edit mode, left-aligned */}
            {item && (
              <Button
                variant="danger"
                size="sm"
                onClick={handleDelete}
                disabled={isPending}
              >
                {del.isPending ? 'DELETING...' : 'DELETE'}
              </Button>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <Button variant="ghost" size="sm" onClick={onClose}>CANCEL</Button>
              {/* No save in edit mode — no PATCH endpoint exists for matches */}
              {!item && (
                <Button variant="primary" size="sm" onClick={handleSave} disabled={isPending}>
                  {create.isPending ? 'SAVING...' : 'SAVE'}
                </Button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

// Matches reference page — list of fixtures with create and delete
export default function MatchesPage() {
  const { activeBankroll } = useBankroll()
  const { matches, isLoading } = useReferenceData(activeBankroll?.ID)
  const [editing, setEditing] = useState<Match | null | undefined>(undefined)

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>MATCHES</h1>
          <span className={styles.count}>{matches.length}</span>
        </div>
        <Button variant="primary" size="sm" onClick={() => setEditing(null)}>
          + NEW
        </Button>
      </div>

      <div className={styles.tableWrapper}>
        <div className={styles.tableHeader} style={{ gridTemplateColumns: '1fr 1fr 1fr auto' }}>
          <span className={styles.headerCell}>HOME TEAM</span>
          <span className={styles.headerCell}>AWAY TEAM</span>
          <span className={styles.headerCell}>COMPETITION</span>
          <span className={styles.headerCell}>DATE</span>
        </div>

        {isLoading ? (
          <div className={styles.state}><span className={styles.stateText}>LOADING...</span></div>
        ) : matches.length === 0 ? (
          <div className={styles.empty}><span className={styles.emptyText}>NO MATCHES YET</span></div>
        ) : (
          matches.map(m => (
            <div
              key={m.ID}
              className={styles.row}
              style={{ gridTemplateColumns: '1fr 1fr 1fr auto' }}
              onClick={() => setEditing(m)}
            >
              <span className={styles.name}>{m.homeTeam?.name ?? '—'}</span>
              <span className={styles.meta}>{m.awayTeam?.name ?? '—'}</span>
              <span className={styles.meta}>{m.competition?.name ?? '—'}</span>
              <span className={styles.id}>
                {m.startTime ? new Date(m.startTime).toLocaleDateString() : '—'}
              </span>
            </div>
          ))
        )}
      </div>

      {editing !== undefined && (
        <MatchModal item={editing} bankrollId={activeBankroll?.ID ?? ''} onClose={() => setEditing(undefined)} />
      )}
    </div>
  )
}
