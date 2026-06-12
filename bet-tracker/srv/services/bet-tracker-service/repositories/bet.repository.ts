import { Bets } from '#cds-models/bettracker';

const BetRepository = {
  // Inserts a new bet and returns its generated ID
  async createBet(data: Record<string, unknown>): Promise<string> {
    const [{ ID }] = await INSERT.into(Bets).entries(data);
    return ID;
  },

  // Fetches a single bet by ID
  async getBetById(id: string): Promise<unknown> {
    return SELECT.one.from(Bets).where({ ID: id });
  },

  // Fetches a bet with its selections in a single query; returns null if not found
  async getBetWithSelections(id: string): Promise<any | null> {
    const bet = await SELECT.one.from(Bets)
      .where({ ID: id })
      .columns('*', { ref: ['selections'], expand: ['*'] }) || null;
    return bet;
  },

  // Updates a bet's result and settledAt timestamp
  async settleBet(id: string, result: string, settledAt: string): Promise<void> {
    await UPDATE(Bets).set({ result, settledAt }).where({ ID: id });
  },

  // Fetches the minimal financial fields needed for capital delta calculation
  async getBetFinancials(id: string): Promise<{ result: string; stake: number; potentialReturn: number; bankroll_ID: string } | null> {
    return await SELECT.one.from(Bets)
      .columns('result', 'stake', 'potentialReturn', 'bankroll_ID')
      .where({ ID: id }) || null;
  },

  // Deletes a bet by ID
  async deleteBet(id: string): Promise<void> {
    await DELETE.from(Bets).where({ ID: id });
  },
};

export { BetRepository };
