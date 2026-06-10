import Nav from './Nav'
import styles from './Layout.module.css'

interface Props {
  children: React.ReactNode
}

// Root shell: fixed sidebar nav + scrollable main content
export default function Layout({ children }: Props) {
  return (
    <div className={styles.root}>
      <Nav />
      <main className={styles.main}>{children}</main>
    </div>
  )
}
