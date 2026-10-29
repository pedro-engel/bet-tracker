import { describe, it, expect } from 'vitest'
import { filterMatches, computeSummary, matchupVenueFor } from './statsFilter'
import type { MatchEntry } from '../api/types'

// ── Helpers ────────────────────────────────────────────────────────────────

function makeStats(team: number, opp: number) {
  return {
    corners:        { team, opponent: opp },
    yellow_cards:   { team, opponent: opp },
    red_cards:      { team, opponent: opp },
    possession:     { team, opponent: opp },
    shots:          { team, opponent: opp },
    shots_on_target:{ team, opponent: opp },
    fouls:          { team, opponent: opp },
    offsides:       { team, opponent: opp },
  }
}

function makeMatch(
  id: number,
  homeId: number,
  awayId: number,
  statTeam = 0,
  statOpp = 0,
): MatchEntry {
  return {
    id,
    date: 1700000000 + id,
    tournament: 'Liga',
    home: { id: homeId, name: `Team ${homeId}`, score: null },
    away: { id: awayId, name: `Team ${awayId}`, score: null },
    stats: makeStats(statTeam, statOpp),
  }
}

// Entity under test is team 10
const ENTITY = 10
const OTHER  = 99

// ── filterMatches ──────────────────────────────────────────────────────────

describe('filterMatches', () => {
  // Matches: [home10, away10, away10, home10, home10, home10, away10]
  const m = [
    makeMatch(1, ENTITY, OTHER), // home
    makeMatch(2, OTHER, ENTITY), // away
    makeMatch(3, OTHER, ENTITY), // away
    makeMatch(4, ENTITY, OTHER), // home
    makeMatch(5, ENTITY, OTHER), // home
    makeMatch(6, ENTITY, OTHER), // home
    makeMatch(7, OTHER, ENTITY), // away
  ]

  describe('venue filter', () => {
    it("'home' keeps only matches where home.id === entityId", () => {
      const result = filterMatches(m, ENTITY, 'all', 'home')
      expect(result.map(x => x.id)).toEqual([1, 4, 5, 6])
    })

    it("'away' keeps only matches where away.id === entityId", () => {
      const result = filterMatches(m, ENTITY, 'all', 'away')
      expect(result.map(x => x.id)).toEqual([2, 3, 7])
    })

    it("'all' keeps all matches", () => {
      const result = filterMatches(m, ENTITY, 'all', 'all')
      expect(result).toHaveLength(7)
    })
  })

  describe('recency filter', () => {
    it("'last5' on a 3-match array returns all 3 (no error, no empty)", () => {
      const three = [makeMatch(1, ENTITY, OTHER), makeMatch(2, OTHER, ENTITY), makeMatch(3, ENTITY, OTHER)]
      const result = filterMatches(three, ENTITY, 'last5', 'all')
      expect(result).toHaveLength(3)
    })

    it("'last5' on a 7-match array returns exactly 5", () => {
      const result = filterMatches(m, ENTITY, 'last5', 'all')
      expect(result).toHaveLength(5)
    })

    it("'last10' on 7 matches returns all 7", () => {
      const result = filterMatches(m, ENTITY, 'last10', 'all')
      expect(result).toHaveLength(7)
    })

    it('preserves original order', () => {
      const result = filterMatches(m, ENTITY, 'last5', 'all')
      expect(result.map(x => x.id)).toEqual([1, 2, 3, 4, 5])
    })
  })
})

// ── computeSummary ─────────────────────────────────────────────────────────

describe('computeSummary', () => {
  it('empty array returns all-zero EntitySummary with matches_played 0', () => {
    const result = computeSummary([])
    expect(result).toEqual({
      matches_played: 0,
      avg_corners: 0, avg_yellow_cards: 0, avg_red_cards: 0,
      avg_possession: 0, avg_shots: 0, avg_shots_on_target: 0,
      avg_fouls: 0, avg_offsides: 0,
    })
  })

  it('2-match fixture averages each of 8 stat fields using .team side, rounded to 2 decimals', () => {
    // Match A: all team stats = 4
    // Match B: all team stats = 7
    // Expected avg = (4 + 7) / 2 = 5.5
    const matchA = makeMatch(1, ENTITY, OTHER, 4, 10)
    const matchB = makeMatch(2, ENTITY, OTHER, 7, 20)

    const result = computeSummary([matchA, matchB])

    expect(result.matches_played).toBe(2)
    expect(result.avg_corners).toBe(5.5)
    expect(result.avg_yellow_cards).toBe(5.5)
    expect(result.avg_red_cards).toBe(5.5)
    expect(result.avg_possession).toBe(5.5)
    expect(result.avg_shots).toBe(5.5)
    expect(result.avg_shots_on_target).toBe(5.5)
    expect(result.avg_fouls).toBe(5.5)
    expect(result.avg_offsides).toBe(5.5)
  })

  it('rounds to 2 decimal places', () => {
    // 3 matches with team stats 1, 1, 2 → avg = 4/3 = 1.333... → rounds to 1.33
    const matches = [
      makeMatch(1, ENTITY, OTHER, 1, 0),
      makeMatch(2, ENTITY, OTHER, 1, 0),
      makeMatch(3, ENTITY, OTHER, 2, 0),
    ]
    const result = computeSummary(matches)
    expect(result.avg_corners).toBe(1.33)
  })
})

// ── matchupVenueFor ────────────────────────────────────────────────────────

describe('matchupVenueFor', () => {
  it("('left', 'home') → 'home'", () => {
    expect(matchupVenueFor('left', 'home')).toBe('home')
  })

  it("('right', 'home') → 'away'", () => {
    expect(matchupVenueFor('right', 'home')).toBe('away')
  })

  it("('right', 'away') → 'home'", () => {
    expect(matchupVenueFor('right', 'away')).toBe('home')
  })

  it("(_, 'all') → 'all'", () => {
    expect(matchupVenueFor('left', 'all')).toBe('all')
    expect(matchupVenueFor('right', 'all')).toBe('all')
  })

  it("('left', 'away') → 'away'", () => {
    expect(matchupVenueFor('left', 'away')).toBe('away')
  })
})
