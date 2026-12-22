import { Bankrolls, Bets, Tipsters, Bookmakers } from '#cds-models/bettracker';
import { readField, normalizeRow } from '../common/read-field';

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
