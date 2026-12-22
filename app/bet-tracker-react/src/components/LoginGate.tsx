import { useState, useSyncExternalStore } from 'react'
import { isLoggedIn, login, onAuthChange } from '../api/auth'
import styles from './BankrollPicker.module.css'

// Full-screen local login gate. Only rendered in the local/dev setup where the
// CAP backend uses mocked basic auth. Credentials are held in memory only.
export default function LoginGate({ children }: { children: React.ReactNode }) {
  const loggedIn = useSyncExternalStore(onAuthChange, isLoggedIn)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (loggedIn) return <>{children}</>

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) {
      setError('Username is required')
      return
    }
    setError('')
    login(username.trim(), password)
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.brand}>
            <span className={styles.brandAccent}>BET</span>
            <span className={styles.brandText}>TRACKER</span>
          </div>
          <h1 className={styles.title}>SIGN IN</h1>
          <p className={styles.subtitle}>Local development access</p>
        </div>

        <form className={styles.createForm} onSubmit={submit}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>USERNAME</label>
            <input
              className={styles.input}
              type="text"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>PASSWORD</label>
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {error && <span className={styles.error}>{error}</span>}
          <div className={styles.createActions}>
            <button className={styles.submitBtn} type="submit">
              SIGN IN
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
