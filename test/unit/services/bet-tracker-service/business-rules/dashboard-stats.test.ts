import { describe, it, expect } from '@jest/globals';
import DashboardStats from '../../../../../srv/services/bet-tracker-service/business-rules/dashboard-stats';

// Mirrors the frontend lib/betStats.test.ts fixtures to lock server/client parity
const mkBet = (o: any = {}) => ({
  ID: 'b1',
  betType: 'SINGLE',
  stake: 10,
  potentialReturn: 20,
  result: 'WIN',
  placedAt: '2026-01-01T10:00:00Z',
  settledAt: '2026-01-01T12:00:00Z',
  ...o,
});

describe('DashboardStats.betProfit', () => {
  it('WIN → potentialReturn − stake', () => {
    expect(DashboardStats.betProfit(mkBet({ stake: 10, potentialReturn: 25, result: 'WIN' }))).toBe(15);
  });
  it('LOSS → −stake', () => {
    expect(DashboardStats.betProfit(mkBet({ stake: 10, result: 'LOSS' }))).toBe(-10);
  });
  it('HALF_WIN → (potentialReturn − stake) / 2', () => {
    expect(DashboardStats.betProfit(mkBet({ stake: 10, potentialReturn: 30, result: 'HALF_WIN' }))).toBe(10);
  });
  it('HALF_LOSS → −stake / 2', () => {
    expect(DashboardStats.betProfit(mkBet({ stake: 10, result: 'HALF_LOSS' }))).toBe(-5);
  });
  it('VOID / CANCELLED → 0', () => {
    expect(DashboardStats.betProfit(mkBet({ result: 'VOID' }))).toBe(0);
    expect(DashboardStats.betProfit(mkBet({ result: 'CANCELLED' }))).toBe(0);
  });
  it('PENDING or no settledAt → null', () => {
    expect(DashboardStats.betProfit(mkBet({ result: 'PENDING' }))).toBeNull();
    expect(DashboardStats.betProfit(mkBet({ result: 'WIN', settledAt: null }))).toBeNull();
  });
});

describe('DashboardStats.compute — KPIs', () => {
  it('counts only settled bets and sums profit', () => {
    const bets = [
      mkBet({ ID: 'b1', stake: 10, potentialReturn: 20, result: 'WIN' }),
      mkBet({ ID: 'b2', stake: 10, result: 'LOSS' }),
      mkBet({ ID: 'b3', stake: 5, result: 'PENDING', settledAt: null }),
    ];
    const stats: any = DashboardStats.compute(bets, null, { dateFrom: null, dateTo: null });
    expect(stats.kpis.betCount).toBe(2);
    expect(stats.kpis.profit).toBe(0);
  });

  it('ROI guards divide-by-zero', () => {
    const stats: any = DashboardStats.compute([], null, { dateFrom: null, dateTo: null });
    expect(stats.kpis.roi).toBe(0);
  });

  it('progression uses bankroll capital delta when available', () => {
    const stats: any = DashboardStats.compute(
      [mkBet({ result: 'WIN', stake: 10, potentialReturn: 20 })],
      { initialCapital: 1000, currentCapital: 1012.5 },
      { dateFrom: null, dateTo: null },
    );
    expect(stats.kpis.progression).toBeCloseTo(12.5, 5);
  });

  it('progression falls back to total profit without a bankroll', () => {
    const stats: any = DashboardStats.compute(
      [mkBet({ result: 'WIN', stake: 10, potentialReturn: 25 })],
      null,
      { dateFrom: null, dateTo: null },
    );
    expect(stats.kpis.progression).toBe(15);
  });
});

describe('DashboardStats.compute — filters', () => {
  const bets = [
    mkBet({ ID: 'a', placedAt: '2026-10-01T10:00:00Z', tipster: { ID: 't1', name: 'T1' }, result: 'WIN', stake: 10, potentialReturn: 20 }),
    mkBet({ ID: 'b', placedAt: '2026-10-20T10:00:00Z', tipster: { ID: 't2', name: 'T2' }, result: 'LOSS', stake: 10 }),
  ];

  it('filters by date range (inclusive)', () => {
    const stats: any = DashboardStats.compute(bets, null, { dateFrom: '2026-10-10', dateTo: null });
    expect(stats.kpis.betCount).toBe(1);
  });

  it('filters by tipster id', () => {
    const stats: any = DashboardStats.compute(bets, null, { dateFrom: null, dateTo: null, tipsterFilter: 't1' });
    expect(stats.kpis.betCount).toBe(1);
    expect(stats.kpis.profit).toBe(10);
  });

  it('filters by championship via selection or match.competition', () => {
    const withComp = [
      mkBet({ ID: 'c', result: 'WIN', stake: 10, potentialReturn: 20, selections: [{ competition: { ID: 'comp1', name: 'Liga' } }] }),
      mkBet({ ID: 'd', result: 'WIN', stake: 10, potentialReturn: 20, selections: [{ match: { competition: { ID: 'comp2', name: 'Cup' } } }] }),
    ];
    const stats: any = DashboardStats.compute(withComp, null, { dateFrom: null, dateTo: null, championshipFilter: 'comp1' });
    expect(stats.kpis.betCount).toBe(1);
  });
});

describe('DashboardStats.compute — breakdowns & recent', () => {
  it('breaks down by tipster sorted by profit ascending', () => {
    const bets = [
      mkBet({ ID: 'a', result: 'WIN', stake: 10, potentialReturn: 30, tipster: { ID: 't1', name: 'Good' } }),
      mkBet({ ID: 'b', result: 'LOSS', stake: 10, tipster: { ID: 't2', name: 'Bad' } }),
    ];
    const stats: any = DashboardStats.compute(bets, null, { dateFrom: null, dateTo: null });
    expect(stats.breakdowns.tipster[0].label).toBe('Bad'); // lowest profit first
    expect(stats.breakdowns.tipster[0].profit).toBe(-10);
    expect(stats.breakdowns.tipster[1].label).toBe('Good');
  });

  it('counts a multi-championship bet once per distinct championship', () => {
    const bets = [
      mkBet({
        ID: 'a', result: 'WIN', stake: 10, potentialReturn: 20,
        selections: [
          { competition: { ID: 'comp1', name: 'Liga' } },
          { competition: { ID: 'comp1', name: 'Liga' } },
          { competition: { ID: 'comp2', name: 'Cup' } },
        ],
      }),
    ];
    const stats: any = DashboardStats.compute(bets, null, { dateFrom: null, dateTo: null });
    const liga = stats.breakdowns.championship.find((r: any) => r.key === 'comp1');
    expect(liga.bets).toBe(1); // not double-counted within the same bet
  });

  it('cold streak flags 3+ losses in the last 4 settled', () => {
    const bets = [
      mkBet({ ID: '1', result: 'WIN', settledAt: '2026-01-01T01:00:00Z' }),
      mkBet({ ID: '2', result: 'LOSS', settledAt: '2026-01-01T02:00:00Z' }),
      mkBet({ ID: '3', result: 'LOSS', settledAt: '2026-01-01T03:00:00Z' }),
      mkBet({ ID: '4', result: 'LOSS', settledAt: '2026-01-01T04:00:00Z' }),
    ];
    const stats: any = DashboardStats.compute(bets, null, { dateFrom: null, dateTo: null });
    expect(stats.recent.cold.isCold).toBe(true);
    expect(stats.recent.cold.losses).toBe(3);
  });

  it('builds a cumulative profit series ordered by settledAt', () => {
    const bets = [
      mkBet({ ID: '2', result: 'LOSS', stake: 10, settledAt: '2026-01-02T00:00:00Z' }),
      mkBet({ ID: '1', result: 'WIN', stake: 10, potentialReturn: 30, settledAt: '2026-01-01T00:00:00Z' }),
    ];
    const stats: any = DashboardStats.compute(bets, null, { dateFrom: null, dateTo: null });
    expect(stats.recent.series.map((p: any) => p.cumulative)).toEqual([20, 10]);
  });
});
