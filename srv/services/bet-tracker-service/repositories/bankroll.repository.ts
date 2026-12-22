import { Bankrolls, Bets, Tipsters, Bookmakers } from '#cds-models/bettracker';
import { readField, normalizeRow } from '../common/read-field';

// Normalizes a deeply-expanded bet row into the shape DashboardStats.compute
// expects. On SQLite the expanded associations arrive as camelCase nested
// objects; readField keeps the scalar reads portable to Postgres' lower-casing.
function normalizeDashboardBet(r: any): any {
  const assoc = (o: any) =>
    o ? { ID: readField(o, 'ID'), name: readField(o, 'name') } : null;
  return {
    ID: readField(r, 'ID'),
    betType: readField(r, 'betType'),
    stake: Number(readField(r, 'stake') ?? 0),
    potentialReturn: Number(readField(r, 'potentialReturn') ?? 0),
    result: readField(r, 'result'),
    placedAt: readField(r, 'placedAt'),
    settledAt: readField(r, 'settledAt') ?? null,
    tipster: assoc(readField(r, 'tipster')),
    bookmaker: assoc(readField(r, 'bookmaker')),
    selections: (readField<any[]>(r, 'selections') ?? []).map((s: any) => ({
      competition: assoc(readField(s, 'competition')),
      marketType: assoc(readField(s, 'marketType')),
      match: readField(s, 'match')
        ? { competition: assoc(readField(readField<any>(s, 'match'), 'competition')) }
        : null,
    })),
  };
}

const BankrollRepository = {
  // Fetches a bankroll by ID; returns null if not found
  async getBankrollById(bankrollID: string): Promise<any | null> {
    const row = await SELECT.one.from(Bankrolls).where({ ID: bankrollID }) || null;
    return normalizeRow(row, ['ID', 'name', 'currency', 'user_ID', 'initialCapital', 'currentCapital']);
  },

  // Returns the owner (user_ID) of a bankroll, or null if it does not exist
  async getBankrollOwner(bankrollID: string): Promise<string | null> {
    const row = await SELECT.one.from(Bankrolls).columns('user_ID').where({ ID: bankrollID });
    return readField<string>(row, 'user_ID') ?? null;
  },

  // Fetches all bets for a bankroll
  async getBetsByBankrollId(bankrollID: string): Promise<any[]> {
    const rows = await SELECT.from(Bets).where({ bankroll_ID: bankrollID }) || [];
    return rows.map((r: any) =>
      normalizeRow(r, ['ID', 'stake', 'totalOdds', 'result', 'tipster_ID', 'bookmaker_ID']),
    );
  },

  // Fetches all bets for a bankroll with every association the dashboard
  // computation needs, deeply expanded: tipster, bookmaker, and each
  // selection's marketType, competition and match->competition.
  async getBetsWithDashboardExpands(bankrollID: string): Promise<any[]> {
    // Fluent expand form handles mixed scalar + nested association columns
    // cleanly, which the plain column-list form rejects for to-many expands.
    const rows = await SELECT.from(Bets)
      .where({ bankroll_ID: bankrollID })
      .columns((b: any) => {
        b.ID;
        b.betType;
        b.stake;
        b.potentialReturn;
        b.result;
        b.placedAt;
        b.settledAt;
        b.tipster((t: any) => { t.ID, t.name; });
        b.bookmaker((bk: any) => { bk.ID, bk.name; });
        b.selections((s: any) => {
          s.ID;
          s.marketType((m: any) => { m.ID, m.name; });
          s.competition((c: any) => { c.ID, c.name; });
          s.match((mt: any) => {
            mt.competition((mc: any) => { mc.ID, mc.name; });
          });
        });
      }) || [];
    return rows.map((r: any) => normalizeDashboardBet(r));
  },

  // Fetches tipsters filtered to a set of IDs; returns id->name map
  async getTipstersByIds(ids: string[]): Promise<Record<string, string>> {
    if (ids.length === 0) return {};
    const rows = await SELECT.from(Tipsters).where({ ID: { in: ids } }) || [];
    return Object.fromEntries(rows.map((t: any) => [readField(t, 'ID'), readField(t, 'name')]));
  },

  // Fetches bookmakers filtered to a set of IDs; returns id->name map
  async getBookmakersByIds(ids: string[]): Promise<Record<string, string>> {
    if (ids.length === 0) return {};
    const rows = await SELECT.from(Bookmakers).where({ ID: { in: ids } }) || [];
    return Object.fromEntries(rows.map((b: any) => [readField(b, 'ID'), readField(b, 'name')]));
  },

  // Atomically applies a capital delta to the bankroll's currentCapital
  // (positive = increase, negative = decrease). Using a DB-side increment
  // avoids the lost-update race of a read-modify-write.
  async updateCurrentCapital(bankrollId: string, delta: number): Promise<void> {
    if (delta >= 0) {
      await UPDATE(Bankrolls, bankrollId).set({ currentCapital: { '+=': delta } });
    } else {
      await UPDATE(Bankrolls, bankrollId).set({ currentCapital: { '-=': -delta } });
    }
  },
};

export { BankrollRepository };
