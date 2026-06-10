import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Bet } from '../api/types'
import StatusPill from './StatusPill'
import SelectionSubRow from './SelectionSubRow'
import SettleModal from './SettleModal'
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

// Expandable bet row with toggle for selection sub-rows and settle/edit actions
export default function BetRow({ bet, columns }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [settling, setSettling] = useState(false)
  const navigate = useNavigate()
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
      >
        <button
          className={styles.toggle}
          onClick={() => setExpanded(v => !v)}
          title={expanded ? 'Collapse' : 'Expand'}
        >
          {expanded ? '▾' : '▸'}
        </button>
        <span className={styles.desc}>{desc}</span>
        <span className={styles.badge}>{bet.betType}</span>
        <span className={styles.dir}>{bet.betDirection}</span>
        <span className={styles.text}>{bet.bookmaker?.name ?? '—'}</span>
        <span className={styles.text}>{bet.tipster?.name ?? '—'}</span>
        <span className={styles.number}>{Number(bet.stake).toFixed(2)}</span>
        <span className={styles.number}>{Number(bet.totalOdds).toFixed(2)}</span>
        <span className={styles.number}>{Number(bet.potentialReturn).toFixed(2)}</span>
        <StatusPill result={bet.result} />
        <span className={styles.date}>{formatDate(bet.placedAt)}</span>
        <div className={styles.actions}>
          <button
            className={styles.settleBtn}
            onClick={() => setSettling(true)}
            data-testid="settle-btn"
          >
            [SETTLE]
          </button>
          <button
            className={styles.editBtn}
            onClick={() => navigate(`/update/${bet.ID}`)}
          >
            [EDIT]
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
