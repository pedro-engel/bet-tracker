import type { MatchEntry, EntitySummary, RecencyFilter, VenueFilter } from '../api/types'

// Filter matches by venue (home/away/all relative to entityId) then by recency window
export function filterMatches(
  matches: MatchEntry[],
  entityId: number,
  recency: RecencyFilter,
  venue: VenueFilter,
): MatchEntry[] {
  // Step 1: venue filter
  let filtered: MatchEntry[]
  if (venue === 'home') {
    filtered = matches.filter(m => m.home.id === entityId)
  } else if (venue === 'away') {
    filtered = matches.filter(m => m.away.id === entityId)
  } else {
    filtered = matches
  }

  // Step 2: recency filter — slice(0, n) on fewer than n elements safely returns all
  if (recency === 'last5') return filtered.slice(0, 5)
  if (recency === 'last10') return filtered.slice(0, 10)
  return filtered
}

// Compute per-match averages across 8 stat fields using the `.team` side of each StatPair
export function computeSummary(matches: MatchEntry[]): EntitySummary {
  const n = matches.length
  if (n === 0) {
    return {
      matches_played: 0,
      avg_corners: 0, avg_yellow_cards: 0, avg_red_cards: 0,
      avg_possession: 0, avg_shots: 0, avg_shots_on_target: 0,
      avg_fouls: 0, avg_offsides: 0,
    }
  }

  // Accumulate sums then divide and round to 2 decimal places
  let corners = 0, yellow_cards = 0, red_cards = 0, possession = 0
  let shots = 0, shots_on_target = 0, fouls = 0, offsides = 0

  for (const m of matches) {
    corners += m.stats.corners.team
    yellow_cards += m.stats.yellow_cards.team
    red_cards += m.stats.red_cards.team
    possession += m.stats.possession.team
    shots += m.stats.shots.team
    shots_on_target += m.stats.shots_on_target.team
    fouls += m.stats.fouls.team
    offsides += m.stats.offsides.team
  }

  const r = (v: number) => Math.round((v / n) * 100) / 100

  return {
    matches_played: n,
    avg_corners: r(corners),
    avg_yellow_cards: r(yellow_cards),
    avg_red_cards: r(red_cards),
    avg_possession: r(possession),
    avg_shots: r(shots),
    avg_shots_on_target: r(shots_on_target),
    avg_fouls: r(fouls),
    avg_offsides: r(offsides),
  }
}

// Map a global VenueFilter to the per-side filter for a matchup comparison
export function matchupVenueFor(side: 'left' | 'right', filter: VenueFilter): VenueFilter {
  if (filter === 'all') return 'all'
  if (side === 'left') return filter
  // right side: flip home ↔ away
  return filter === 'home' ? 'away' : 'home'
}
