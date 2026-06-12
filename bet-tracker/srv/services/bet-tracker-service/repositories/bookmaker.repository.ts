import { Bookmakers, Bets } from '#cds-models/bettracker';

const BookmakerRepository = {
  // Returns count of bets that reference this bookmaker within the same bankroll
  async getBetCountByBookmakerId(bookmakerId: string): Promise<number> {
    const bookmaker = await SELECT.one.from(Bookmakers).columns('bankroll_ID').where({ ID: bookmakerId });
    if (!bookmaker) return 0;
    const rows = await SELECT.from(Bets).where({ bookmaker_ID: bookmakerId, bankroll_ID: bookmaker.bankroll_ID }) || [];
    return rows.length;
  },

  // Deletes a bookmaker by ID
  async deleteBookmaker(id: string): Promise<void> {
    await DELETE.from(Bookmakers).where({ ID: id });
  },
};

export { BookmakerRepository };
