import type { Selection } from '../api/types'
import StatusPill from './StatusPill'
import styles from './SelectionSubRow.module.css'

interface Props {
  selection: Selection
  index: number
}

// Indented sub-row showing a single selection within an expanded bet
export default function SelectionSubRow({ selection, index }: Props) {
  const matchLabel = selection.match
    ? `${selection.match.homeTeam?.name ?? '?'} vs ${selection.match.awayTeam?.name ?? '?'}`
    : selection.competition?.name ?? selection.description ?? '—'

  return (
    <div className={styles.row}>
      <span className={styles.index}>{String(index + 1).padStart(2, '0')}</span>
      <span className={styles.match}>{matchLabel}</span>
      <span className={styles.market}>{selection.marketType?.name ?? '—'}</span>
      <span className={styles.pick}>{selection.pick}</span>
      <span className={styles.odds}>{Number(selection.odds).toFixed(2)}</span>
      <StatusPill result={selection.result} />
    </div>
  )
}
