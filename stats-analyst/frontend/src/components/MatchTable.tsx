import type { MatchEntry } from '../api/types'
import styles from './MatchTable.module.css'

interface MatchTableProps {
  matches: MatchEntry[]
  entityId: number
}

interface StatPairCellProps {
  team: number
  opponent: number
}

// Format a unix-seconds timestamp to DD/MM local time
function formatDate(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

// Derive result badge label and CSS class by comparing team vs opponent score
function getResult(match: MatchEntry, entityId: number): { label: string; className: string } {
  const teamScore = match.home.id === entityId ? match.home.score : match.away.score
  const oppScore = match.home.id === entityId ? match.away.score : match.home.score
  if (teamScore === null || oppScore === null) return { label: '–', className: styles.badgeNeutral }
  if (teamScore > oppScore) return { label: 'W', className: styles.badgeW }
  if (teamScore === oppScore) return { label: 'D', className: styles.badgeD }
  return { label: 'L', className: styles.badgeL }
}

// Inline stat pair: bold team value · muted separator · muted opponent value (0·0 always visible)
function StatPairCell({ team, opponent }: StatPairCellProps) {
  return (
    <span className={styles.pair}>
      <span className={styles.pairTeam}>{team}</span>
      <span className={styles.pairSep}> · </span>
      <span className={styles.pairOpp}>{opponent}</span>
    </span>
  )
}

// Match history table with stat pairs per row; shows "Sem dados disponíveis" when empty
export default function MatchTable({ matches, entityId }: MatchTableProps) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>DATA</th>
            <th>ADVERSÁRIO</th>
            <th>RES</th>
            <th>CANTOS</th>
            <th>CA</th>
            <th>CV</th>
            <th>POSSE</th>
            <th>CHUTES</th>
          </tr>
        </thead>
        <tbody>
          {matches.length === 0 ? (
            <tr>
              <td colSpan={8} className={styles.empty}>Sem dados disponíveis</td>
            </tr>
          ) : (
            matches.map(match => {
              const opponent = match.home.id === entityId ? match.away : match.home
              const result = getResult(match, entityId)
              const s = match.stats
              return (
                <tr key={match.id}>
                  <td className={styles.cellDate}>{formatDate(match.date)}</td>
                  <td className={styles.cellTeam}>{opponent.name}</td>
                  <td>
                    <span className={result.className}>{result.label}</span>
                  </td>
                  <td>
                    <StatPairCell team={s.corners.team} opponent={s.corners.opponent} />
                  </td>
                  <td>
                    <StatPairCell team={s.yellow_cards.team} opponent={s.yellow_cards.opponent} />
                  </td>
                  <td>
                    <StatPairCell team={s.red_cards.team} opponent={s.red_cards.opponent} />
                  </td>
                  <td>
                    <StatPairCell team={s.possession.team} opponent={s.possession.opponent} />
                  </td>
                  <td>
                    <StatPairCell team={s.shots_on_target.team} opponent={s.shots_on_target.opponent} />
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
