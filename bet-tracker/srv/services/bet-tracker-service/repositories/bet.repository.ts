const BetRepository = {
  // Inserts a new bet and returns its generated ID
  async createBet(data: Record<string, unknown>): Promise<string> {
    const [{ ID }] = await INSERT.into('bettracker.Bets').entries(data);
    return ID;
  },

  // Fetches a single bet by ID
  async getBetById(id: string): Promise<unknown> {
    return SELECT.one.from('bettracker.Bets').where({ ID: id });
  },

  // Fetches a bet with its selections array; returns null if not found
  async getBetWithSelections(id: string): Promise<any | null> {
    const bet = await SELECT.one.from('bettracker.Bets').where({ ID: id }) || null;
    if (!bet) return null;
    const selections = await SELECT.from('bettracker.Selections').where({ bet_ID: id }) || [];
    return { ...bet, selections };
  },

  // Updates a bet's result and settledAt timestamp
  async settleBet(id: string, result: string, settledAt: string): Promise<void> {
    await UPDATE('bettracker.Bets').set({ result, settledAt }).where({ ID: id });
  },
};

export { BetRepository };
