import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SearchInput from '../components/SearchInput'
import { useLiveMatches } from '../hooks/useLiveMatches'
import { useUpcomingMatches } from '../hooks/useUpcomingMatches'
import type { SearchResult } from '../api/types'
import styles from './SearchPage.module.css'

const MAX_RECENT = 5
const STORAGE_KEY = 'recentSearches'

// Parse recent searches from localStorage, returning an empty array on any failure
function loadRecentSearches(): SearchResult[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// Persist the updated recent searches array to localStorage
function saveRecentSearches(results: SearchResult[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(results))
}

// Format a unix timestamp (seconds) as HH:mm in the browser's local timezone
function formatTime(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Landing page: hero search input, recent team chips, and secondary live/upcoming widgets
export default function SearchPage() {
  const navigate = useNavigate()
  const [inputValue, setInputValue] = useState('')
  const [recentSearches, setRecentSearches] = useState<SearchResult[]>(loadRecentSearches)

  // Silent: loading and error states for secondary widgets are intentionally ignored
  const { data: liveMatches } = useLiveMatches()
  const { data: upcomingMatches } = useUpcomingMatches()

  // Prepend result to recents, deduplicate by id, cap at MAX_RECENT, and persist
  function addRecentSearch(result: SearchResult): void {
    setRecentSearches(prev => {
      const deduped = [result, ...prev.filter(r => r.id !== result.id)].slice(0, MAX_RECENT)
      saveRecentSearches(deduped)
      return deduped
    })
  }

  // Navigate to the team detail page and record the selection in recent searches
  function handleSelect(result: SearchResult): void {
    addRecentSearch(result)
    navigate(`/team/${result.id}`)
  }

  // Navigate to a team from a chip click without re-recording to recents
  function handleChipClick(result: SearchResult): void {
    navigate(`/team/${result.id}`)
  }

  const showChips = inputValue.length === 0 && recentSearches.length > 0

  return (
    <main className={styles.page}>
      <section className={styles.searchArea}>
        <h1 className={styles.heading}>
          stats<span className={styles.dot}>.</span>analyst
        </h1>
        <p className={styles.subheading}>Pesquise um time para ver estatísticas</p>
        <SearchInput onSelect={handleSelect} onValueChange={setInputValue} />
        {showChips && (
          <div className={styles.chips}>
            {recentSearches.map(r => (
              <button key={r.id} className={styles.chip} onClick={() => handleChipClick(r)}>
                {r.name}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className={styles.secondary}>
        {liveMatches && liveMatches.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.sectionHeading}>Ao vivo</h2>
            <ul className={styles.matchList}>
              {liveMatches.map(m => (
                <li key={m.id} className={styles.matchRow}>
                  <span className={styles.teamName}>{m.home.name}</span>
                  <span className={styles.score}>
                    {m.home.score ?? '-'} — {m.away.score ?? '-'}
                  </span>
                  <span className={styles.teamName}>{m.away.name}</span>
                  <span className={styles.meta}>· {m.minute}'</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {upcomingMatches && upcomingMatches.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.sectionHeading}>Hoje</h2>
            <ul className={styles.matchList}>
              {upcomingMatches.map(m => (
                <li key={m.id} className={styles.matchRow}>
                  <span className={styles.time}>{formatTime(m.kickoff)}</span>
                  <span className={styles.teamName}>
                    {m.home.name} vs {m.away.name}
                  </span>
                  <span className={styles.meta}>· {m.tournament}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  )
}
