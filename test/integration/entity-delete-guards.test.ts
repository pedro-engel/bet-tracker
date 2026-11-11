import { describe, expect, it, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const BASE           = '/odata/v4/bet-tracker';
const CREATE_ACTION  = `${BASE}/createBet`;
const USER_ID        = '55555555-0000-0000-0000-000000000001';
const BANKROLL_ID    = '77777777-0000-0000-0000-000000000001';
const TIPSTER_ID     = '33333333-0000-0000-0000-000000000001'; // Pedro Silva
const BOOKMAKER_ID   = '44444444-0000-0000-0000-000000000001'; // Bet365
const COMPETITION_ID = '22222222-0000-0000-0000-000000000001'; // UEFA Champions League
// Match 003 is PSG vs Bayern in UEFA Champions League — used to test competition guard (path 2: via match)
const MATCH_ID       = '66666666-0000-0000-0000-000000000003';
// Real Madrid (team 001) is homeTeam in match 001 — used to test team guard
const TEAM_ID_HOME   = '11111111-0000-0000-0000-000000000001';
const SPORT_ID       = '11111111-1111-0000-0000-000000000001';
const MARKET_ID      = '22222222-2222-0000-0000-000000000001';
const SCORER_MARKET  = '22222222-2222-0000-0000-000000000005';

describe('Entity delete guards', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
  });

  // Creates a minimal SINGLE bet with one selection linked to the given matchId
  async function createTestBet(matchId: string): Promise<void> {
    await srv.POST(CREATE_ACTION, {
      userID      : USER_ID,
      bankrollID  : BANKROLL_ID,
      tipsterID   : TIPSTER_ID,
      bookmakerID : BOOKMAKER_ID,
      betType     : 'SINGLE',
      stake       : 10,
      placedAt    : '2026-11-01T10:00:00Z',
      selections  : [
        { matchID: matchId, sportID: SPORT_ID, marketTypeID: MARKET_ID, pick: 'Home', odds: 2.00 },
      ],
    });
  }

  // Creates a tournament-level bet (selection.competition_ID set directly, no matchID)
  async function createTournamentBet(competitionId: string): Promise<void> {
    await srv.POST(CREATE_ACTION, {
      userID      : USER_ID,
      bankrollID  : BANKROLL_ID,
      tipsterID   : TIPSTER_ID,
      bookmakerID : BOOKMAKER_ID,
      betType     : 'SINGLE',
      stake       : 10,
      placedAt    : '2026-11-01T10:00:00Z',
      selections  : [
        {
          competitionID : competitionId,
          description   : 'Top Scorer UCL',
          sportID       : SPORT_ID,
          marketTypeID  : SCORER_MARKET,
          pick          : 'Mbappe',
          odds          : 5.00,
        },
      ],
    });
  }

  // -------------------------------------------------------------------
  describe('DELETE Competitions', () => {
    it('blocks delete when competition has linked bets via match (path 2) — returns 422', async () => {
      // Create a bet whose selection is linked to a match in COMPETITION_ID (Champions League)
      await createTestBet(MATCH_ID);
      try {
        await srv.DELETE(`${BASE}/Competitions('${COMPETITION_ID}')`);
        expect.fail('should have thrown');
      } catch (e: any) {
        expect(e.response?.status).toBe(422);
        expect(e.response?.data?.error?.message).toContain('linked bets');
      }
    });

    it('blocks delete when competition has directly-linked bets (path 1) — returns 422', async () => {
      // Create a tournament-level bet: selection.competition_ID = COMPETITION_ID directly
      await createTournamentBet(COMPETITION_ID);
      try {
        await srv.DELETE(`${BASE}/Competitions('${COMPETITION_ID}')`);
        expect.fail('should have thrown');
      } catch (e: any) {
        expect(e.response?.status).toBe(422);
        expect(e.response?.data?.error?.message).toContain('linked bets');
      }
    });

    it('allows delete when competition has no linked bets', async () => {
      // Create a fresh competition with no bets, then delete it
      const { data } = await srv.POST(`${BASE}/Competitions`, { name: 'Orphan Cup', sport: 'Football', country: 'Nowhere' });
      const { status } = await srv.DELETE(`${BASE}/Competitions('${data.ID}')`);
      expect(status).toBe(204);
    });
  });

  // -------------------------------------------------------------------
  describe('DELETE Tipsters', () => {
    it('blocks delete when tipster has linked bets — returns 422', async () => {
      // createTestBet uses TIPSTER_ID (Pedro Silva)
      await createTestBet(MATCH_ID);
      try {
        await srv.DELETE(`${BASE}/Tipsters('${TIPSTER_ID}')`);
        expect.fail('should have thrown');
      } catch (e: any) {
        expect(e.response?.status).toBe(422);
        expect(e.response?.data?.error?.message).toContain('linked bets');
      }
    });

    it('allows delete when tipster has no linked bets', async () => {
      // Create a fresh tipster with no bets, then delete it
      const { data } = await srv.POST(`${BASE}/Tipsters`, { name: 'Orphan Tipster' });
      const { status } = await srv.DELETE(`${BASE}/Tipsters('${data.ID}')`);
      expect(status).toBe(204);
    });
  });

  // -------------------------------------------------------------------
  describe('DELETE Bookmakers', () => {
    it('blocks delete when bookmaker has linked bets — returns 422', async () => {
      // createTestBet uses BOOKMAKER_ID (Bet365)
      await createTestBet(MATCH_ID);
      try {
        await srv.DELETE(`${BASE}/Bookmakers('${BOOKMAKER_ID}')`);
        expect.fail('should have thrown');
      } catch (e: any) {
        expect(e.response?.status).toBe(422);
        expect(e.response?.data?.error?.message).toContain('linked bets');
      }
    });

    it('allows delete when bookmaker has no linked bets', async () => {
      // Create a fresh bookmaker with no bets, then delete it
      const { data } = await srv.POST(`${BASE}/Bookmakers`, { name: 'Orphan Bookmaker' });
      const { status } = await srv.DELETE(`${BASE}/Bookmakers('${data.ID}')`);
      expect(status).toBe(204);
    });
  });

  // -------------------------------------------------------------------
  describe('DELETE Teams', () => {
    it('blocks delete when team is used in a match — returns 422', async () => {
      // Real Madrid (TEAM_ID_HOME) is homeTeam in match 001 — no bet needed
      try {
        await srv.DELETE(`${BASE}/Teams('${TEAM_ID_HOME}')`);
        expect.fail('should have thrown');
      } catch (e: any) {
        expect(e.response?.status).toBe(422);
        expect(e.response?.data?.error?.message).toContain('matches');
      }
    });

    it('allows delete when team is not used in any match', async () => {
      // Create a fresh team not in any match, then delete it
      const { data } = await srv.POST(`${BASE}/Teams`, { name: 'Orphan FC' });
      const { status } = await srv.DELETE(`${BASE}/Teams('${data.ID}')`);
      expect(status).toBe(204);
    });
  });
});
