import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Bet } from '../api/types'
import StatusPill from './StatusPill'
import SelectionSubRow from './SelectionSubRow'
import SettleModal from './SettleModal'
import { useDeleteBet } from '../hooks/useMutations'
import styles from './BetRow.module.css'

interface Props {
  bet: Bet
  columns: string
}

// Formats a timestamp string as DD/MM/YYYY
function formatDate(ts: string) {
  const d = new Date(ts)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

// Clicking a row opens the settle dialog; expand toggle and edit button stop propagation
export default function BetRow({ bet, columns }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [settling, setSettling] = useState(false)
  const navigate = useNavigate()
  const deleteBet = useDeleteBet()
  const selCount = bet.selections?.length ?? 0

  const desc =
    selCount === 1
      ? bet.selections?.[0]?.pick ?? '—'
      : `${selCount} selections`

  return (
    <>
      <div
        className={[styles.row, expanded ? styles.rowExpanded : ''].join(' ')}
        style={{ gridTemplateColumns: columns }}
        data-testid="bet-row"
        onClick={() => setSettling(true)}
      >
        <button
          className={styles.toggle}
          onClick={e => { e.stopPropagation(); setExpanded(v => !v) }}
          title={expanded ? 'Collapse' : 'Expand'}
        >
          {expanded ? '▾' : '▸'}
        </button>
        <span className={styles.desc}>{desc}</span>
        <span className={styles.badge}>{bet.betType}</span>
        <span className={styles.text}>{bet.bookmaker?.name ?? '—'}</span>
        <span className={styles.text}>{bet.tipster?.name ?? '—'}</span>
        <span className={styles.number}>{Number(bet.stake).toFixed(2)}</span>
        <span className={styles.number}>{Number(bet.totalOdds).toFixed(2)}</span>
        <span className={styles.number}>{Number(bet.potentialReturn).toFixed(2)}</span>
        <StatusPill result={bet.result} />
        <div className={styles.dateCell}>
          <span className={styles.date}>{formatDate(bet.placedAt)}</span>
          <button
            className={styles.editBtn}
            onClick={e => { e.stopPropagation(); navigate(`/update/${bet.ID}`) }}
            data-testid="edit-btn"
          >
            [EDIT]
          </button>
          <button
            className={styles.deleteBtn}
            onClick={e => {
              e.stopPropagation()
              if (window.confirm('Delete this bet and all its selections?')) {
                deleteBet.mutate(bet.ID)
              }
            }}
            data-testid="delete-btn"
          >
            [DELETE]
          </button>
        </div>
      </div>

      {expanded && (bet.selections ?? []).map((sel, i) => (
        <SelectionSubRow key={sel.ID} selection={sel} index={i} />
      ))}

      {settling && (
        <SettleModal bet={bet} onClose={() => setSettling(false)} />
      )}
    </>
  )
}
