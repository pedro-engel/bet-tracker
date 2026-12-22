// Server-side dashboard statistics. This is a faithful port of the frontend
// lib/betStats.ts computeDashboardStats so the dashboard no longer needs to
// pull every bet into the browser. Parity is locked by characterization tests.

type SelectionRow = {
  competition?: { ID?: string; name?: string } | null;
  match?: { competition?: { ID?: string; name?: string } | null } | null;
  marketType?: { ID?: string; name?: string } | null;
};

type BetRow = {
  ID: string;
  betType: string;
  stake: number;
  potentialReturn: number;
  result: string;
  placedAt: string;
  settledAt?: string | null;
  tipster?: { ID?: string; name?: string } | null;
  bookmaker?: { ID?: string; name?: string } | null;
  selections?: SelectionRow[] | null;
};

type BankrollRow = {
  initialCapital?: number | null;
  currentCapital?: number | null;
} | null;

export type DashboardFilters = {
  dateFrom?: string | null;
  dateTo?: string | null;
  tipsterFilter?: string;
  bookmakerFilter?: string;
  championshipFilter?: string;
};

type Acc = { label: string; stake: number; profit: number; count: number };

const DashboardStats = {
  // Profit for a settled bet; null when pending or missing settledAt
  betProfit(bet: BetRow): number | null {
    if (bet.result === 'PENDING' || !bet.settledAt) return null;
    switch (bet.result) {
      case 'WIN':       return bet.potentialReturn - bet.stake;
      case 'LOSS':      return -bet.stake;
      case 'HALF_WIN':  return (bet.potentialReturn - bet.stake) / 2;
      case 'HALF_LOSS': return -bet.stake / 2;
      case 'VOID':
      case 'CANCELLED': return 0;
      default:          return null;
    }
  },

  _isLoss(result: string): boolean {
    return result === 'LOSS' || result === 'HALF_LOSS';
  },

  _accumulate(map: Map<string, Acc>, key: string, label: string, stake: number, profit: number): void {
    const existing = map.get(key);
    if (existing) {
      existing.profit += profit;
      existing.stake += stake;
      existing.count += 1;
    } else {
      map.set(key, { label, stake, profit, count: 1 });
    }
  },

  _toSortedRows(map: Map<string, Acc>): Array<{ key: string; label: string; bets: number; profit: number; roi: number }> {
    return Array.from(map.entries())
      .map(([key, { label, stake, profit, count }]) => ({
        key,
        label,
        bets: count,
        profit,
        roi: stake === 0 ? 0 : profit / stake,
      }))
      .sort((a, b) => a.profit - b.profit);
  },

  // Mirrors computeDashboardStats in the frontend exactly
  compute(bets: BetRow[], bankroll: BankrollRow, filters: DashboardFilters): Record<string, unknown> {
    const { dateFrom, dateTo, tipsterFilter, bookmakerFilter, championshipFilter } = filters;

    let filtered = bets;
    if (dateFrom != null) filtered = filtered.filter(b => b.placedAt.slice(0, 10) >= dateFrom);
    if (dateTo != null)   filtered = filtered.filter(b => b.placedAt.slice(0, 10) <= dateTo);
    if (tipsterFilter !== undefined)      filtered = filtered.filter(b => b.tipster?.ID === tipsterFilter);
    if (bookmakerFilter !== undefined)    filtered = filtered.filter(b => b.bookmaker?.ID === bookmakerFilter);
    if (championshipFilter !== undefined) filtered = filtered.filter(b =>
      (b.selections ?? []).some(sel =>
        sel.competition?.ID === championshipFilter ||
        sel.match?.competition?.ID === championshipFilter),
    );

    const settled = filtered.filter(b => this.betProfit(b) !== null);

    let totalProfit = 0;
    let totalStake = 0;
    for (const bet of settled) {
      totalProfit += this.betProfit(bet) as number;
      totalStake += bet.stake;
    }

    const roi = totalStake === 0 ? 0 : totalProfit / totalStake;
    const progression =
      bankroll?.initialCapital != null && bankroll?.currentCapital != null
        ? Number(bankroll.currentCapital) - Number(bankroll.initialCapital)
        : totalProfit;

    const champMap = new Map<string, Acc>();
    const marketMap = new Map<string, Acc>();
    const tipsterMap = new Map<string, Acc>();
    const betTypeMap = new Map<string, Acc>();
    const bookmakerMap = new Map<string, Acc>();

    for (const bet of settled) {
      const p = this.betProfit(bet) as number;

      this._accumulate(tipsterMap, bet.tipster?.ID ?? '—', bet.tipster?.name ?? '—', bet.stake, p);
      this._accumulate(bookmakerMap, bet.bookmaker?.ID ?? '—', bet.bookmaker?.name ?? '—', bet.stake, p);
      this._accumulate(betTypeMap, bet.betType, bet.betType, bet.stake, p);

      const selections = bet.selections ?? [];
      if (selections.length === 0) {
        this._accumulate(champMap, '—', 'Sem campeonato', bet.stake, p);
        this._accumulate(marketMap, '—', 'Sem mercado', bet.stake, p);
      } else {
        const champSeen = new Set<string>();
        const marketSeen = new Set<string>();
        for (const sel of selections) {
          const compName = sel.competition?.name ?? sel.match?.competition?.name;
          const compKey = sel.competition?.ID ?? sel.match?.competition?.ID ?? '—';
          if (!champSeen.has(compKey)) {
            champSeen.add(compKey);
            this._accumulate(champMap, compKey, compName ?? 'Sem campeonato', bet.stake, p);
          }
          const mktKey = sel.marketType?.ID ?? '—';
          if (!marketSeen.has(mktKey)) {
            marketSeen.add(mktKey);
            this._accumulate(marketMap, mktKey, sel.marketType?.name ?? 'Sem mercado', bet.stake, p);
          }
        }
      }
    }

    const sortedSettled = [...settled].sort((a, b) =>
      (a.settledAt ?? '').localeCompare(b.settledAt ?? ''));

    let cumulative = 0;
    const series = sortedSettled.map((bet, idx) => {
      cumulative += this.betProfit(bet) as number;
      return { index: idx, cumulative };
    });

    const results = sortedSettled.slice(-10).map(b => b.result);
    const last4 = sortedSettled.slice(-4);
    const of = Math.min(4, settled.length);
    const losses = last4.filter(b => this._isLoss(b.result)).length;
    const isCold = losses >= 3 && of >= 4;

    return {
      kpis: { betCount: settled.length, profit: totalProfit, roi, progression },
      recent: { series, results, cold: { losses, of, isCold } },
      breakdowns: {
        championship: this._toSortedRows(champMap),
        tipster: this._toSortedRows(tipsterMap),
        market: this._toSortedRows(marketMap),
        betType: this._toSortedRows(betTypeMap),
        bookmaker: this._toSortedRows(bookmakerMap),
      },
    };
  },
};

export default DashboardStats;
