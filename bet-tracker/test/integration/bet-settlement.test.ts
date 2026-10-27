import { describe, expect, it, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const SETTLE_ACTION = '/odata/v4/bet-tracker/updateBetResult';
const CREATE_ACTION = '/odata/v4/bet-tracker/createBet';

// Master data for creating new test bets
const USER_ID      = '55555555-0000-0000-0000-000000000001';
const BANKROLL_ID  = '77777777-0000-0000-0000-000000000001';
const TIPSTER_ID   = '33333333-0000-0000-0000-000000000001';
const BOOKMAKER_ID = '44444444-0000-0000-0000-000000000001';
const MATCH_ID_1   = '66666666-0000-0000-0000-000000000001';
const MATCH_ID_2   = '66666666-0000-0000-0000-000000000002';
const MATCH_ID_3   = '66666666-0000-0000-0000-000000000003';
const SPORT_ID     = '11111111-1111-0000-0000-000000000001';
const MARKET_WINNER = '22222222-2222-0000-0000-000000000001';

describe('updateBetResult action', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');
  let testBetId: string;
  let testSelId: string;

  beforeEach(async () => {
    await srv.data.reset();
    // Create a fresh SINGLE PENDING bet for each test
    const { data: betData } = await srv.POST(CREATE_ACTION, {
      userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
      betType: 'SINGLE', stake: 25, placedAt: '2026-05-18T10:00:00Z',
      selections: [
        { matchID: MATCH_ID_1, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Test Team', odds: 1.65 },
      ],
    });
    testBetId = betData.ID;
    const { data: selData } = await srv.GET(`/odata/v4/bet-tracker/Bets('${testBetId}')?$expand=selections`);
    testSelId = selData.selections[0].ID;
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
      betType: 'MULTIPLE', stake: 30, placedAt: '2026-05-18T10:00:00Z',
      selections: [
        { matchID: MATCH_ID_1, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Team A', odds: 2.00 },
        { matchID: MATCH_ID_2, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Team B', odds: 2.10 },
        { matchID: MATCH_ID_3, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Team C', odds: 1.75 },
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
        betId: testBetId,
        selections: [{ id: testSelId, result: selResult }],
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
        betId: testBetId,
        selections: [{ id: testSelId, result: 'WIN' }],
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
        betId: testBetId,
        selections: [{ id: testSelId, result: 'WIN' }],
      });

      const { data } = await srv.GET(`/odata/v4/bet-tracker/Selections('${testSelId}')`);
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
          selections: [{ id: testSelId, result: 'WIN' }],
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(404);
    });


    it('422 when payload includes an extra unknown selection ID', async () => {
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: testBetId,
          selections: [
            { id: testSelId,                 result: 'WIN' },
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
          betId: testBetId,
          selections: [{ id: testSelId, result: 'PENDING' }],
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });
  });

  describe('capital updates on settlement', () => {
    // Creates a fresh SINGLE bet and returns its ID and selection ID
    async function createSingleBet(stake: number, odds: number): Promise<{ betId: string; selId: string }> {
      const { data } = await srv.POST(CREATE_ACTION, {
        userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
        betType: 'SINGLE', stake, placedAt: '2026-06-01T10:00:00Z',
        selections: [
          { matchID: MATCH_ID_1, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Home', odds },
        ],
      });
      const selIds = await getSelectionIds(data.ID);
      return { betId: data.ID, selId: selIds[0] };
    }

    // Fetches the current capital of the test bankroll
    async function getBankrollCapital(): Promise<number> {
      const { data } = await srv.GET(`/odata/v4/bet-tracker/Bankrolls('${BANKROLL_ID}')`);
      return Number(data.currentCapital);
    }

    it('WIN: increases currentCapital by potentialReturn - stake', async () => {
      const stake = 100;
      const odds = 2.5;
      const potentialReturn = stake * odds; // 250
      const { betId, selId } = await createSingleBet(stake, odds);
      const capitalBefore = await getBankrollCapital();

      await srv.POST(SETTLE_ACTION, { betId, selections: [{ id: selId, result: 'WIN' }] });

      const capitalAfter = await getBankrollCapital();
      expect(capitalAfter).toBeCloseTo(capitalBefore + (potentialReturn - stake), 2);
    });

    it('LOSS: decreases currentCapital by stake', async () => {
      const stake = 50;
      const odds = 1.8;
      const { betId, selId } = await createSingleBet(stake, odds);
      const capitalBefore = await getBankrollCapital();

      await srv.POST(SETTLE_ACTION, { betId, selections: [{ id: selId, result: 'LOSS' }] });

      const capitalAfter = await getBankrollCapital();
      expect(capitalAfter).toBeCloseTo(capitalBefore - stake, 2);
    });

    it('VOID: leaves currentCapital unchanged', async () => {
      const { betId, selId } = await createSingleBet(75, 2.0);
      const capitalBefore = await getBankrollCapital();

      await srv.POST(SETTLE_ACTION, { betId, selections: [{ id: selId, result: 'VOID' }] });

      const capitalAfter = await getBankrollCapital();
      expect(capitalAfter).toBeCloseTo(capitalBefore, 2);
    });

    it('re-settlement WIN→LOSS: reverses WIN delta and applies LOSS delta', async () => {
      const stake = 80;
      const odds = 2.0;
      const potentialReturn = stake * odds; // 160
      const { betId, selId } = await createSingleBet(stake, odds);
      const capitalBefore = await getBankrollCapital();

      // First settle as WIN
      await srv.POST(SETTLE_ACTION, { betId, selections: [{ id: selId, result: 'WIN' }] });
      const afterWin = await getBankrollCapital();
      expect(afterWin).toBeCloseTo(capitalBefore + (potentialReturn - stake), 2);

      // Re-settle as LOSS
      await srv.POST(SETTLE_ACTION, { betId, selections: [{ id: selId, result: 'LOSS' }] });
      const afterLoss = await getBankrollCapital();
      // Should be: capitalBefore - stake (WIN reversed, LOSS applied)
      expect(afterLoss).toBeCloseTo(capitalBefore - stake, 2);
    });

    it('HALF_WIN: increases currentCapital by half the profit', async () => {
      const stake = 100;
      const odds = 2.0;
      const potentialReturn = stake * odds; // 200
      const { betId, selId } = await createSingleBet(stake, odds);
      const capitalBefore = await getBankrollCapital();

      await srv.POST(SETTLE_ACTION, { betId, selections: [{ id: selId, result: 'HALF_WIN' }] });

      const capitalAfter = await getBankrollCapital();
      expect(capitalAfter).toBeCloseTo(capitalBefore + (potentialReturn - stake) / 2, 2);
    });

    it('HALF_LOSS: decreases currentCapital by half the stake', async () => {
      const stake = 60;
      const odds = 1.9;
      const { betId, selId } = await createSingleBet(stake, odds);
      const capitalBefore = await getBankrollCapital();

      await srv.POST(SETTLE_ACTION, { betId, selections: [{ id: selId, result: 'HALF_LOSS' }] });

      const capitalAfter = await getBankrollCapital();
      expect(capitalAfter).toBeCloseTo(capitalBefore - stake / 2, 2);
    });
  });
});
