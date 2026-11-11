import { describe, it, expect, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const BANKROLL_ID = '77777777-0000-0000-0000-000000000001';
const UNKNOWN_ID  = '00000000-0000-0000-0000-000000000000';
const STATS_URL   = (id: string) =>
  `/odata/v4/bet-tracker/Bankrolls('${id}')/BetTrackerService.getBankrollStats()`;

// Master data for creating test bets
const USER_ID      = '55555555-0000-0000-0000-000000000001';
const TIPSTER_ID   = '33333333-0000-0000-0000-000000000001';
const BOOKMAKER_ID = '44444444-0000-0000-0000-000000000001';
const MATCH_ID_1   = '66666666-0000-0000-0000-000000000001';
const MATCH_ID_2   = '66666666-0000-0000-0000-000000000002';
const SPORT_ID     = '11111111-1111-0000-0000-000000000001';
const MARKET_WINNER = '22222222-2222-0000-0000-000000000001';
const CREATE_ACTION = '/odata/v4/bet-tracker/createBet';
const SETTLE_ACTION = '/odata/v4/bet-tracker/updateBetResult';

describe('getBankrollStats bound function', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
    // Create 4 test bets: 2 settled (WIN/LOSS), 2 pending
    // Settled WIN bet
    let createRes = await srv.POST(CREATE_ACTION, {
      userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
      betType: 'SINGLE', stake: 50, placedAt: '2026-05-14T10:00:00Z',
      selections: [
        { matchID: MATCH_ID_1, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Real Madrid', odds: 1.85 },
      ],
    });
    let betId = createRes.data.ID;
    let selRes = await srv.GET(`/odata/v4/bet-tracker/Bets('${betId}')?$expand=selections`);
    let selId = selRes.data.selections[0].ID;
    await srv.POST(SETTLE_ACTION, {
      betId: betId,
      selections: [{ id: selId, result: 'WIN' }],
    });

    // Settled LOSS bet
    createRes = await srv.POST(CREATE_ACTION, {
      userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
      betType: 'SINGLE', stake: 30, placedAt: '2026-05-15T12:00:00Z',
      selections: [
        { matchID: MATCH_ID_2, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Manchester City', odds: 1.75 },
      ],
    });
    betId = createRes.data.ID;
    selRes = await srv.GET(`/odata/v4/bet-tracker/Bets('${betId}')?$expand=selections`);
    selId = selRes.data.selections[0].ID;
    await srv.POST(SETTLE_ACTION, {
      betId: betId,
      selections: [{ id: selId, result: 'LOSS' }],
    });

    // Pending bet 1
    await srv.POST(CREATE_ACTION, {
      userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
      betType: 'SINGLE', stake: 25, placedAt: '2026-05-16T15:00:00Z',
      selections: [
        { matchID: MATCH_ID_1, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Juventus', odds: 1.65 },
      ],
    });

    // Pending bet 2
    await srv.POST(CREATE_ACTION, {
      userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
      betType: 'SINGLE', stake: 25, placedAt: '2026-05-17T19:00:00Z',
      selections: [
        { matchID: MATCH_ID_2, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'PSG', odds: 2.00 },
      ],
    });
  });

  it('returns P&L stats for an existing bankroll', async () => {
    const { status, data } = await srv.GET(STATS_URL(BANKROLL_ID));

    expect(status).toBe(200);
    expect(data.bankrollID).toBe(BANKROLL_ID);
    expect(data.bankrollName).toBe('Principal');
    expect(data.currency).toBe('BRL');

    // 4 bets total (2 settled, 2 pending) in seed data for this bankroll
    expect(data.totalBets).toBe(4);
    expect(data.settledBets).toBe(2);
    expect(data.pendingBets).toBe(2);

    expect(data.wins).toBe(1);
    expect(data.losses).toBe(1);
    expect(data.totalStaked).toBe(80);
    expect(data.totalReturned).toBe(92.5);
    expect(data.profit).toBe(12.5);
    expect(data.roi).toBe(15.625);
    expect(data.winRate).toBe(0.5);
    expect(data.averageOdds).toBe(1.8);

    expect(Array.isArray(data.byTipster)).toBe(true);
    expect(data.byTipster.length).toBeGreaterThan(0);
    expect(Array.isArray(data.byBookmaker)).toBe(true);
    expect(data.byBookmaker.length).toBeGreaterThan(0);
  });

  it('returns 404 for a bankroll that does not exist', async () => {
    let err: any;
    try {
      await srv.GET(STATS_URL(UNKNOWN_ID));
    } catch (e: any) { err = e; }

    expect(err.status).toBe(404);
  });
});
