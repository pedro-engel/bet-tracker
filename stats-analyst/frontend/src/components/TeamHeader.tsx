import styles from './TeamHeader.module.css'

interface TeamHeaderProps {
  name: string
  logo: string
  onBack(): void
  onCompare(): void
}

// Page header with team logo, name, back navigation, and compare action button
export default function TeamHeader({ name, logo, onBack, onCompare }: TeamHeaderProps) {
  return (
    <header className={styles.header}>
      <button className={styles.backBtn} onClick={onBack} aria-label="Voltar">
        ←
      </button>
      <img
        src={logo}
        alt=""
        className={styles.logo}
        onError={e => {
          ;(e.target as HTMLImageElement).style.display = 'none'
        }}
      />
      <h1 className={styles.name}>{name}</h1>
      <button className={styles.compareBtn} onClick={onCompare}>
        + Comparar
      </button>
    </header>
  )
}
