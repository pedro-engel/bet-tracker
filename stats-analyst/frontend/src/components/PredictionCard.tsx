import styles from './PredictionCard.module.css'

interface PredictionCardProps {
  event: string
  probability?: number
  valueRating?: 'value' | 'no-value' | null
}

// Prediction card: locked/"Em breve" state when probability is undefined (phase 1), numeric when provided (phase 2)
export default function PredictionCard({ event, probability, valueRating }: PredictionCardProps) {
  return (
    <div className={probability === undefined ? styles.cardLocked : styles.card}>
      <span className={styles.event}>{event}</span>
      {probability === undefined ? (
        <div className={styles.lockedState}>
          <span className={styles.lockIcon}>🔒</span>
          <span className={styles.badgeSoon}>Em breve</span>
        </div>
      ) : (
        <div className={styles.liveState}>
          <span className={styles.probability}>{(probability * 100).toFixed(1)}%</span>
          {valueRating === 'value' && (
            <span className={styles.badgeValue}>Valor</span>
          )}
          {valueRating === 'no-value' && (
            <span className={styles.badgeNoValue}>Sem valor</span>
          )}
        </div>
      )}
    </div>
  )
}
