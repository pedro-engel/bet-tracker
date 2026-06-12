import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import BankrollSwitcher from './BankrollSwitcher'
import styles from './Nav.module.css'

const mainLinks = [
  { to: '/', label: 'LIST BETS', icon: '▤' },
  { to: '/create', label: 'NEW BET', icon: '+' },
]

const refLinks = [
  { to: '/bookmakers', label: 'BOOKMAKERS', icon: '◈' },
  { to: '/tipsters', label: 'TIPSTERS', icon: '◉' },
  { to: '/teams', label: 'TEAMS', icon: '◎' },
  { to: '/matches', label: 'MATCHES', icon: '⚽' },
  { to: '/competitions', label: 'COMPETITIONS', icon: '◇' },
  { to: '/sports', label: 'SPORTS', icon: '⊕' },
  { to: '/markets', label: 'MARKETS', icon: '⊞' },
]

// Left sidebar navigation with bankroll switcher, main links, and collapsible reference data links
export default function Nav() {
  const [refOpen, setRefOpen] = useState(true)

  return (
    <nav className={styles.nav}>
      <div className={styles.brand}>
        <span className={styles.brandAccent}>BET</span>
        <span className={styles.brandText}>TRACKER</span>
      </div>
      <BankrollSwitcher />
      <div className={styles.links}>
        {mainLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              [styles.link, isActive ? styles.active : ''].join(' ')
            }
          >
            <span className={styles.icon}>{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </div>
      <div className={styles.refSection}>
        <button className={styles.refToggle} onClick={() => setRefOpen(v => !v)}>
          <span className={styles.refLabel}>REFERENCE DATA</span>
          <span className={styles.refChevron}>{refOpen ? '▾' : '▸'}</span>
        </button>
        {refOpen && refLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              [styles.link, styles.refLink, isActive ? styles.active : ''].join(' ')
            }
          >
            <span className={styles.icon}>{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </div>
      <div className={styles.footer}>
        <span className={styles.footerText}>OData v4 / CAP</span>
      </div>
    </nav>
  )
}
