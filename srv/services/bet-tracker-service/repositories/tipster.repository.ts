import { Bets } from '#cds-models/bettracker';

export const TipsterRepository = {
  // Counts bets linked to a tipster
  async countLinkedBets(id: string): Promise<number> {
    const rows = await SELECT.from(Bets).columns('ID').where({ tipster_ID: id });
    return (rows || []).length;
  },
};
