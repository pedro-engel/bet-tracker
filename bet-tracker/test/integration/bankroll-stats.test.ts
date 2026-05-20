import { describe, it, expect, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const BANKROLL_ID = '77777777-0000-0000-0000-000000000001';
const UNKNOWN_ID  = '00000000-0000-0000-0000-000000000000';
const STATS_URL   = (id: string) =>
  `/odata/v4/bet-tracker/Bankrolls('${id}')/BetTrackerService.getBankrollStats()`;

describe('getBankrollStats bound function', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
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
