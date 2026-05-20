const BankrollRepository = {
  // Fetches a bankroll by ID; returns null if not found
  async getBankrollById(bankrollID: string): Promise<any | null> {
    return await SELECT.one.from('bettracker.Bankrolls').where({ ID: bankrollID }) || null;
  },

  // Fetches all bets for a bankroll
  async getBetsByBankrollId(bankrollID: string): Promise<any[]> {
    return await SELECT.from('bettracker.Bets').where({ bankroll_ID: bankrollID }) || [];
  },

  // Fetches all tipsters as an id->name map
  async getAllTipsters(): Promise<Record<string, string>> {
    const rows = await SELECT.from('bettracker.Tipsters') || [];
    return Object.fromEntries(rows.map((t: any) => [t.ID, t.name]));
  },

  // Fetches all bookmakers as an id->name map
  async getAllBookmakers(): Promise<Record<string, string>> {
    const rows = await SELECT.from('bettracker.Bookmakers') || [];
    return Object.fromEntries(rows.map((b: any) => [b.ID, b.name]));
  },
};

export { BankrollRepository };
