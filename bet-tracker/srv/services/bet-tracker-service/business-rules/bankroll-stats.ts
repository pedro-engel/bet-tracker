type BankrollRecord = { ID: string; name: string; currency: string };
type BetRecord = { ID: string; stake: number; totalOdds: number; result: string; tipster_ID: string | null; bookmaker_ID: string | null };

const BankrollStatsRule = {
  // Computes full P&L stats for a bankroll from its bets and lookup maps
  compute(
    bankroll: BankrollRecord,
    bets: BetRecord[],
    tipsters: Record<string, string>,
    bookmakers: Record<string, string>,
  ): Record<string, unknown> {
    const settled = bets.filter(b => b.result !== 'PENDING');
    const pending = bets.filter(b => b.result === 'PENDING');
    const overall = this._metrics(settled);
    const avgOdds = settled.length > 0
      ? this._round(settled.reduce((s, b) => s + Number(b.totalOdds), 0) / settled.length, 4)
      : 0;

    return {
      bankrollID:   bankroll.ID,
      bankrollName: bankroll.name,
      currency:     bankroll.currency,
      totalBets:    bets.length,
      settledBets:  settled.length,
      pendingBets:  pending.length,
      ...overall,
      averageOdds: avgOdds,
      byTipster:   this._groupBy(settled, b => b.tipster_ID, tipsters),
      byBookmaker: this._groupBy(settled, b => b.bookmaker_ID, bookmakers),
    };
  },

  // Groups bets by a key function and computes metrics per group
  _groupBy(
    bets: BetRecord[],
    keyFn: (b: BetRecord) => string | null,
    nameMap: Record<string, string>,
  ): Record<string, unknown>[] {
    const groups = new Map<string, { id: string | null; bets: BetRecord[] }>();
    for (const b of bets) {
      const id  = keyFn(b);
      const key = id ?? '__unknown__';
      if (!groups.has(key)) groups.set(key, { id, bets: [] });
      groups.get(key)!.bets.push(b);
    }
    return Array.from(groups.values()).map(({ id, bets: g }) => ({
      id,
      name:      id ? (nameMap[id] ?? 'Unknown') : 'Unknown',
      totalBets: g.length,
      ...this._metrics(g),
    }));
  },

  // Computes financial and count metrics for a set of settled bets
  _metrics(bets: BetRecord[]): Record<string, unknown> {
    let wins = 0, losses = 0, halfWins = 0, halfLosses = 0, voids = 0, cancelled = 0;
    let totalStaked = 0, totalReturned = 0;

    for (const b of bets) {
      const s = Number(b.stake);
      const o = Number(b.totalOdds);
      totalStaked += s;
      switch (b.result) {
        case 'WIN':       wins++;       totalReturned += s * o;                   break;
        case 'LOSS':      losses++;                                                break;
        case 'HALF_WIN':  halfWins++;   totalReturned += (s / 2) * o + (s / 2);  break;
        case 'HALF_LOSS': halfLosses++; totalReturned += s / 2;                   break;
        case 'VOID':      voids++;      totalReturned += s;                       break;
        case 'CANCELLED': cancelled++;  totalReturned += s;                       break;
      }
    }

    const profit   = totalReturned - totalStaked;
    const decisive = wins + losses + halfWins + halfLosses;
    return {
      wins, losses, halfWins, halfLosses, voids, cancelled,
      totalStaked:   this._round(totalStaked, 2),
      totalReturned: this._round(totalReturned, 2),
      profit:        this._round(profit, 2),
      roi:           totalStaked > 0 ? this._round(profit / totalStaked * 100, 4) : 0,
      // strict win rate: HALF_WIN/HALF_LOSS are decisive but not wins
      winRate:       decisive > 0    ? this._round(wins / decisive, 4)            : 0,
    };
  },

  // Rounds a number to the given decimal places
  _round(value: number, decimals: number): number {
    return Math.round(value * 10 ** decimals) / 10 ** decimals;
  },
};

export default BankrollStatsRule;
