import { NavLink } from 'react-router-dom'
import BankrollSwitcher from './BankrollSwitcher'
import styles from './Nav.module.css'

const links = [
  { to: '/', label: 'LIST BETS', icon: '▤' },
  { to: '/create', label: 'NEW BET', icon: '+' },
  { to: '/dashboard', label: 'DASHBOARD', icon: '▣' },
]

// Left sidebar navigation with bankroll switcher and accent highlight on active route
export default function Nav() {
  return (
    <nav className={styles.nav}>
      <div className={styles.brand}>
        <span className={styles.brandAccent}>BET</span>
        <span className={styles.brandText}>TRACKER</span>
      </div>
      <BankrollSwitcher />
      <div className={styles.links}>
        {links.map((link) => (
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
      <div className={styles.footer}>
        <span className={styles.footerText}>OData v4 / CAP</span>
      </div>
    </nav>
  )
}
