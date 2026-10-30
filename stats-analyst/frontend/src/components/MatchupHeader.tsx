import { Link } from 'react-router-dom'
import type { EntityInfo } from '../api/types'
import styles from './MatchupHeader.module.css'

interface MatchupHeaderProps {
  teamA: EntityInfo
  teamB: EntityInfo
  onSwap(): void
  onChangeA(): void
  onChangeB(): void
}

// Head-to-head page header with back navigation, two team name links, swap control, and change icons
export default function MatchupHeader({ teamA, teamB, onSwap, onChangeA, onChangeB }: MatchupHeaderProps) {
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.backBtn} aria-label="Voltar">←</Link>

      <div className={styles.side}>
        <img
          src={teamA.logo}
          alt=""
          className={styles.logo}
          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
        <div className={styles.teamInfo}>
          <Link to={`/team/${teamA.id}`} className={styles.teamLink}>{teamA.name}</Link>
          <span className={styles.venueHint}>(casa)</span>
        </div>
        <button className={styles.editBtn} onClick={onChangeA} aria-label="Trocar time A">✎</button>
      </div>

      <button className={styles.swapBtn} onClick={onSwap} aria-label="Inverter times">⇄</button>

      <div className={`${styles.side} ${styles.sideRight}`}>
        <button className={styles.editBtn} onClick={onChangeB} aria-label="Trocar time B">✎</button>
        <div className={`${styles.teamInfo} ${styles.teamInfoRight}`}>
          <Link to={`/team/${teamB.id}`} className={styles.teamLink}>{teamB.name}</Link>
        </div>
        <img
          src={teamB.logo}
          alt=""
          className={styles.logo}
          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
      </div>
    </header>
  )
}
