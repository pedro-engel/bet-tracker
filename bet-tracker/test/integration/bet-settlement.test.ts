import { describe, expect, it, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const SETTLE_ACTION = '/odata/v4/bet-tracker/updateBetResult';
const CREATE_ACTION = '/odata/v4/bet-tracker/createBet';

// Seed data: PENDING bets
const SINGLE_PENDING_BET_ID = '88888888-0000-0000-0000-000000000004';
const SINGLE_PENDING_SEL_ID = '99999999-0000-0000-0000-000000000005';

// Seed data: already-settled bet (result = WIN)
const ALREADY_SETTLED_BET_ID = '88888888-0000-0000-0000-000000000001';

// Master data for creating new test bets
const USER_ID      = '55555555-0000-0000-0000-000000000001';
const BANKROLL_ID  = '77777777-0000-0000-0000-000000000001';
const TIPSTER_ID   = '33333333-0000-0000-0000-000000000001';
const BOOKMAKER_ID = '44444444-0000-0000-0000-000000000001';
const MATCH_ID_1   = '66666666-0000-0000-0000-000000000001';
const MATCH_ID_2   = '66666666-0000-0000-0000-000000000002';
const MATCH_ID_3   = '66666666-0000-0000-0000-000000000003';

describe('updateBetResult action', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
  });

  // Returns all selection IDs for a bet via OData expand
  async function getSelectionIds(betId: string): Promise<string[]> {
    const { data } = await srv.GET(`/odata/v4/bet-tracker/Bets('${betId}')?$expand=selections`);
    return data.selections.map((s: any) => s.ID);
  }

  // Creates a fresh 3-selection MULTIPLE bet and returns its ID + selection IDs
  async function createMultipleBet(): Promise<{ betId: string; selIds: string[] }> {
    const { data } = await srv.POST(CREATE_ACTION, {
      userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
      betType: 'MULTIPLE', betDirection: 'BACK', stake: 30, placedAt: '2026-05-18T10:00:00Z',
      selections: [
        { matchID: MATCH_ID_1, sport: 'Futebol', marketType: 'Match Winner', pick: 'Team A', odds: 2.00 },
        { matchID: MATCH_ID_2, sport: 'Futebol', marketType: 'Match Winner', pick: 'Team B', odds: 2.10 },
        { matchID: MATCH_ID_3, sport: 'Futebol', marketType: 'Match Winner', pick: 'Team C', odds: 1.75 },
      ],
    });
    const selIds = await getSelectionIds(data.ID);
    return { betId: data.ID, selIds };
  }

  describe('SINGLE bet — all result mappings', () => {
    it.each([
      ['WIN',       'WIN'      ],
      ['LOSS',      'LOSS'     ],
      ['VOID',      'VOID'     ],
      ['HALF_WIN',  'HALF_WIN' ],
      ['HALF_LOSS', 'HALF_LOSS'],
      ['CANCELLED', 'CANCELLED'],
    ])('selection %s → bet result %s', async (selResult, expected) => {
      const { status, data } = await srv.POST(SETTLE_ACTION, {
        betId: SINGLE_PENDING_BET_ID,
        selections: [{ id: SINGLE_PENDING_SEL_ID, result: selResult }],
      });

      expect(status).toBe(200);
      expect(data.result).toBe(expected);
      expect(data.settledAt).not.toBeNull();
    });
  });

  describe('SINGLE bet — settledAt is a recent timestamp', () => {
    it('settledAt falls between before and after the call', async () => {
      const before = new Date();
      const { data } = await srv.POST(SETTLE_ACTION, {
        betId: SINGLE_PENDING_BET_ID,
        selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'WIN' }],
      });
      const after = new Date();

      const settled = new Date(data.settledAt);
      expect(settled.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(settled.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });

  describe('SINGLE bet — selection result is persisted', () => {
    it('stores the selection result on the Selections record', async () => {
      await srv.POST(SETTLE_ACTION, {
        betId: SINGLE_PENDING_BET_ID,
        selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'WIN' }],
      });

      const { data } = await srv.GET(`/odata/v4/bet-tracker/Selections('${SINGLE_PENDING_SEL_ID}')`);
      expect(data.result).toBe('WIN');
    });
  });

  describe('MULTIPLE bet — result derivation', () => {
    it.each([
      ['all WIN',               ['WIN',       'WIN',       'WIN'      ], 'WIN'      ],
      ['one LOSS rest WIN',     ['LOSS',      'WIN',       'WIN'      ], 'LOSS'     ],
      ['LOSS + VOID',           ['LOSS',      'VOID',      'WIN'      ], 'LOSS'     ],
      ['one VOID rest WIN',     ['WIN',       'VOID',      'WIN'      ], 'WIN'      ],
      ['all VOID',              ['VOID',      'VOID',      'VOID'     ], 'VOID'     ],
      ['all CANCELLED',         ['CANCELLED', 'CANCELLED', 'CANCELLED'], 'VOID'     ],
      ['VOID + CANCELLED',      ['VOID',      'CANCELLED', 'VOID'     ], 'VOID'     ],
      ['HALF_WIN rest WIN',     ['HALF_WIN',  'WIN',       'WIN'      ], 'HALF_WIN' ],
      ['HALF_LOSS rest WIN',    ['HALF_LOSS', 'WIN',       'WIN'      ], 'HALF_LOSS'],
      ['HALF_WIN + HALF_LOSS',  ['HALF_WIN',  'HALF_LOSS', 'WIN'      ], 'HALF_LOSS'],
      ['HALF_WIN + VOID + WIN', ['HALF_WIN',  'VOID',      'WIN'      ], 'HALF_WIN' ],
    ])('%s → %s', async (_, selResults, expected) => {
      const { betId, selIds } = await createMultipleBet();

      const { status, data } = await srv.POST(SETTLE_ACTION, {
        betId,
        selections: selIds.map((id, i) => ({ id, result: selResults[i] })),
      });

      expect(status).toBe(200);
      expect(data.result).toBe(expected);
      expect(data.settledAt).not.toBeNull();
    });
  });

  describe('error cases', () => {
    it('404 when betId does not exist', async () => {
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: '00000000-0000-0000-0000-000000000000',
          selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'WIN' }],
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(404);
    });

    it('422 when bet is already settled', async () => {
      const selIds = await getSelectionIds(ALREADY_SETTLED_BET_ID);
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: ALREADY_SETTLED_BET_ID,
          selections: selIds.map(id => ({ id, result: 'WIN' })),
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });

    it('422 when payload includes an extra unknown selection ID', async () => {
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: SINGLE_PENDING_BET_ID,
          selections: [
            { id: SINGLE_PENDING_SEL_ID,                 result: 'WIN' },
            { id: '00000000-dead-beef-0000-000000000000', result: 'WIN' },
          ],
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });

    it('422 when a selection ID is missing from the payload', async () => {
      const { betId } = await createMultipleBet();
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, { betId, selections: [] });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });

    it('422 when any selection result is PENDING', async () => {
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: SINGLE_PENDING_BET_ID,
          selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'PENDING' }],
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });
  });
});
