import { describe, it, expect, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const BANKROLL_ID = '77777777-0000-0000-0000-000000000001';
const UNKNOWN_ID  = '00000000-0000-0000-0000-000000000000';

// Bound function with string args; empty strings mean "no filter".
const DASHBOARD_URL = (id: string) =>
  `/odata/v4/bet-tracker/Bankrolls('${id}')/BetTrackerService.getDashboardStats` +
  `(dateFrom='',dateTo='',tipsterFilter='',bookmakerFilter='',championshipFilter='')`;

// Master data for creating test bets
const USER_ID       = '55555555-0000-0000-0000-000000000001';
const TIPSTER_ID    = '33333333-0000-0000-0000-000000000001';
const BOOKMAKER_ID  = '44444444-0000-0000-0000-000000000001';
const MATCH_ID_1    = '66666666-0000-0000-0000-000000000001';
const MATCH_ID_2    = '66666666-0000-0000-0000-000000000002';
const SPORT_ID      = '11111111-1111-0000-0000-000000000001';
const MARKET_WINNER = '22222222-2222-0000-0000-000000000001';
const CREATE_ACTION = '/odata/v4/bet-tracker/createBet';
const SETTLE_ACTION = '/odata/v4/bet-tracker/updateBetResult';

async function createAndSettle(srv: any, stake: number, placedAt: string, matchID: string, result: string) {
  const createRes = await srv.POST(CREATE_ACTION, {
    userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
    betType: 'SINGLE', stake, placedAt,
    selections: [
      { matchID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Team', odds: 2 },
    ],
  });
  const betId = createRes.data.ID;
  if (result) {
    const selRes = await srv.GET(`/odata/v4/bet-tracker/Bets('${betId}')?$expand=selections`);
    const selId = selRes.data.selections[0].ID;
    await srv.POST(SETTLE_ACTION, { betId, selections: [{ id: selId, result }] });
  }
  return betId;
}

describe('getDashboardStats bound function', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
    // Principal bankroll starts empty in seed; create a known mix.
    await createAndSettle(srv, 50, '2026-05-14T10:00:00Z', MATCH_ID_1, 'WIN');  // profit = 2*50 - 50 = 50
    await createAndSettle(srv, 30, '2026-05-15T12:00:00Z', MATCH_ID_2, 'LOSS'); // profit = -30
    await createAndSettle(srv, 25, '2026-05-16T15:00:00Z', MATCH_ID_1, '');     // pending
  });

  it('returns dashboard stats with the expected shape and values', async () => {
    const { status, data } = await srv.GET(DASHBOARD_URL(BANKROLL_ID));

    expect(status).toBe(200);

    // KPIs: 2 settled bets, profit = 50 - 30 = 20
    expect(data.kpis.betCount).toBe(2);
    expect(Number(data.kpis.profit)).toBe(20);
    // ROI = profit / totalStake = 20 / 80 = 0.25
    expect(Number(data.kpis.roi)).toBeCloseTo(0.25, 4);

    // recent block
    expect(Array.isArray(data.recent.series)).toBe(true);
    expect(data.recent.series.length).toBe(2);
    expect(Array.isArray(data.recent.results)).toBe(true);
    expect(data.recent.results).toEqual(['WIN', 'LOSS']);
    expect(data.recent.cold).toBeDefined();
    expect(data.recent.cold.of).toBe(2);
    expect(data.recent.cold.isCold).toBe(false);

    // breakdowns: all five dimensions present as arrays
    expect(Array.isArray(data.breakdowns.championship)).toBe(true);
    expect(Array.isArray(data.breakdowns.tipster)).toBe(true);
    expect(Array.isArray(data.breakdowns.market)).toBe(true);
    expect(Array.isArray(data.breakdowns.betType)).toBe(true);
    expect(Array.isArray(data.breakdowns.bookmaker)).toBe(true);

    // tipster breakdown aggregates both settled bets under the one tipster
    expect(data.breakdowns.tipster.length).toBe(1);
    expect(data.breakdowns.tipster[0].bets).toBe(2);
    expect(Number(data.breakdowns.tipster[0].profit)).toBe(20);
    expect(data.breakdowns.tipster[0].key).toBe(TIPSTER_ID);
  });

  it('narrows results with a tipster filter that matches nothing', async () => {
    const url =
      `/odata/v4/bet-tracker/Bankrolls('${BANKROLL_ID}')/BetTrackerService.getDashboardStats` +
      `(dateFrom='',dateTo='',tipsterFilter='00000000-0000-0000-0000-000000000099',bookmakerFilter='',championshipFilter='')`;
    const { status, data } = await srv.GET(url);

    expect(status).toBe(200);
    expect(data.kpis.betCount).toBe(0);
    expect(Number(data.kpis.profit)).toBe(0);
    expect(data.breakdowns.tipster.length).toBe(0);
  });

  it('returns 404 for a bankroll that does not exist', async () => {
    let err: any;
    try {
      await srv.GET(DASHBOARD_URL(UNKNOWN_ID));
    } catch (e: any) { err = e; }

    expect(err.status).toBe(404);
  });
});
