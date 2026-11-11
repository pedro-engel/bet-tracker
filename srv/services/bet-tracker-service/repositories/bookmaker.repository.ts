import { Bets } from '#cds-models/bettracker';

export const BookmakerRepository = {
  // Counts bets linked to a bookmaker
  async countLinkedBets(id: string): Promise<number> {
    const rows = await SELECT.from(Bets).columns('ID').where({ bookmaker_ID: id });
    return (rows || []).length;
  },
};
