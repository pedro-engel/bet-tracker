import { Bankrolls, Bets, Tipsters, Bookmakers } from '#cds-models/bettracker';

const BankrollRepository = {
  // Fetches a bankroll by ID; returns null if not found
  async getBankrollById(bankrollID: string): Promise<any | null> {
    return await SELECT.one.from(Bankrolls).where({ ID: bankrollID }) || null;
  },

  // Fetches all bets for a bankroll
  async getBetsByBankrollId(bankrollID: string): Promise<any[]> {
    return await SELECT.from(Bets).where({ bankroll_ID: bankrollID }) || [];
  },

  // Fetches tipsters filtered to a set of IDs; returns id->name map
  async getTipstersByIds(ids: string[]): Promise<Record<string, string>> {
    if (ids.length === 0) return {};
    const rows = await SELECT.from(Tipsters).where({ ID: { in: ids } }) || [];
    return Object.fromEntries(rows.map((t: any) => [t.ID, t.name]));
  },

  // Fetches bookmakers filtered to a set of IDs; returns id->name map
  async getBookmakersByIds(ids: string[]): Promise<Record<string, string>> {
    if (ids.length === 0) return {};
    const rows = await SELECT.from(Bookmakers).where({ ID: { in: ids } }) || [];
    return Object.fromEntries(rows.map((b: any) => [b.ID, b.name]));
  },

  // Applies a capital delta to the bankroll's currentCapital (positive = increase, negative = decrease)
  async updateCurrentCapital(bankrollId: string, delta: number): Promise<void> {
    const bankroll = await SELECT.one.from(Bankrolls).columns('currentCapital').where({ ID: bankrollId });
    if (!bankroll) return;
    const newCapital = Number(bankroll.currentCapital ?? 0) + delta;
    await UPDATE(Bankrolls).set({ currentCapital: newCapital }).where({ ID: bankrollId });
  },

  // Updates bankroll settings (name, currency, initialCapital)
  async updateBankroll(id: string, data: { name?: string; currency?: string; initialCapital?: number }): Promise<void> {
    await UPDATE(Bankrolls).set(data).where({ ID: id });
  },
};

export { BankrollRepository };
