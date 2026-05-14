const BetRepository = {
  async createBet(data: Record<string, unknown>): Promise<string> {
    const [{ ID }] = await INSERT.into('bettracker.Bets').entries(data);
    return ID;
  },
  async getBetById(id: string): Promise<unknown> {
    return SELECT.one.from('bettracker.Bets').where({ ID: id });
  },
};
export { BetRepository };
